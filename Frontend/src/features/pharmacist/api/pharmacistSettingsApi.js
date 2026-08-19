import axios from "axios";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").trim();
const PROFILE_PATH = "/api/pharmacist/profile";
const PREFERENCES_PATH = "/api/pharmacist/profile/preferences";

// Configured base first, then the same-origin relative path. The hardcoded localhost ports that used
// to sit between them fired three connection-refused requests on every 404 in a deployed environment
// before reaching the candidate that works.
const API_BASE_CANDIDATES = [
  API_BASE_URL,
  "",
].filter((value, index, array) => value !== undefined && value !== null && array.indexOf(value) === index);

const buildUrl = (base, path) => `${base}${path}`;

// read the current session token and attach Authorization so requests act as the logged-in pharmacist.
const getAuthHeaders = () => {
  try {
    const rawSession = localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");
    if (!rawSession) return {};

    const session = JSON.parse(rawSession);
    if (!session?.token) return {};

    return { Authorization: `Bearer ${session.token}` };
  } catch (error) {
    console.warn("Failed to parse pharmacist session token", error);
    return {};
  }
};

// detect transient server errors so callers can retry instead of failing immediately.
const isRetryableApiError = (error) => {
  const status = error?.response?.status;
  if (!status) return true;
  return status === 404 || (status >= 500 && status <= 599);
};

// centralize request + retry logic so all pharmacist API calls are resilient and consistent.
const requestPharmacistApi = async (requestFn) => {
  let lastError;
  for (const baseUrl of API_BASE_CANDIDATES) {
    try {
      return await requestFn(baseUrl);
    } catch (error) {
      lastError = error;
      if (!isRetryableApiError(error)) {
        throw error;
      }
    }
  }
  throw lastError || new Error("Unable to connect to pharmacist settings API");
};

export const getPharmacistProfileSettings = async () => {
  const response = await requestPharmacistApi((base) =>
    axios.get(buildUrl(base, PROFILE_PATH), { timeout: 5000, headers: getAuthHeaders() })
  );
  return response.data;
};

// fetch profile/preferences so UI and hooks show the latest pharmacist settings.
export const updatePharmacistProfile = async (payload) => {
  const response = await requestPharmacistApi((base) =>
    axios.put(buildUrl(base, PROFILE_PATH), payload, {
      timeout: 5000,
      headers: getAuthHeaders(),
    })
  );
  return response.data;
};

// persist pharmacist contact/profile edits so other components can refresh from authoritative data.
export const updatePharmacistPreferences = async (payload) => {
  const response = await requestPharmacistApi((base) =>
    axios.put(buildUrl(base, PREFERENCES_PATH), payload, {
      timeout: 5000,
      headers: getAuthHeaders(),
    })
  );
  return response.data;
};

// save notification/UX preferences so they persist across reloads and sync between tabs.
export const getPharmacistReadNotificationIds = async () => {
  const data = await getPharmacistProfileSettings();
  return data?.readNotificationIds || "";
};

// read server-side list of seen notifications so read state is shared across devices.
export const updatePharmacistReadNotificationIds = async (readNotificationIds) => {
  const response = await updatePharmacistPreferences({
    readNotificationIds: readNotificationIds || "",
  });
  return response?.readNotificationIds || "";
};

