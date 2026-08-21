import axios from "axios";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").trim();
const PROFILE_PATH = `${API_BASE_URL}/api/pharmacist/profile`;
const PREFERENCES_PATH = `${API_BASE_URL}/api/pharmacist/profile/preferences`;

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

export const getPharmacistProfileSettings = async () => {
  try {
    const response = await axios.get(PROFILE_PATH, {
      timeout: 5000,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    console.warn("Failed to fetch pharmacist profile settings", error?.message || error);
    return null;
  }
};

// fetch profile/preferences so UI and hooks show the latest pharmacist settings.
export const updatePharmacistProfile = async (payload) => {
  try {
    const response = await axios.put(PROFILE_PATH, payload, {
      timeout: 5000,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    console.warn("Failed to update pharmacist profile", error?.message || error);
    return null;
  }
};

// persist pharmacist contact/profile edits so other components can refresh from authoritative data.
export const updatePharmacistPreferences = async (payload) => {
  try {
    const response = await axios.put(PREFERENCES_PATH, payload, {
      timeout: 5000,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    console.warn("Failed to update pharmacist preferences", error?.message || error);
    return null;
  }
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

