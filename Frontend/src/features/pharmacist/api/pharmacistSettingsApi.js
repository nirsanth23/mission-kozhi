import axios from "axios";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").trim();
const PROFILE_PATH = "/api/pharmacist/profile";
const PREFERENCES_PATH = "/api/pharmacist/profile/preferences";

const API_BASE_CANDIDATES = [
  API_BASE_URL,
  "http://localhost:8080",
  "http://localhost:8082",
  "http://localhost:8081",
  "",
].filter((value, index, array) => value !== undefined && value !== null && array.indexOf(value) === index);

const buildUrl = (base, path) => `${base}${path}`;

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

const isRetryableApiError = (error) => {
  const status = error?.response?.status;
  if (!status) return true;
  return status === 404 || (status >= 500 && status <= 599);
};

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

export const updatePharmacistProfile = async (payload) => {
  const response = await requestPharmacistApi((base) =>
    axios.put(buildUrl(base, PROFILE_PATH), payload, {
      timeout: 5000,
      headers: getAuthHeaders(),
    })
  );
  return response.data;
};

export const updatePharmacistPreferences = async (payload) => {
  const response = await requestPharmacistApi((base) =>
    axios.put(buildUrl(base, PREFERENCES_PATH), payload, {
      timeout: 5000,
      headers: getAuthHeaders(),
    })
  );
  return response.data;
};

export const getPharmacistReadNotificationIds = async () => {
  const data = await getPharmacistProfileSettings();
  return data?.readNotificationIds || "";
};

export const updatePharmacistReadNotificationIds = async (readNotificationIds) => {
  const response = await updatePharmacistPreferences({
    readNotificationIds: readNotificationIds || "",
  });
  return response?.readNotificationIds || "";
};
