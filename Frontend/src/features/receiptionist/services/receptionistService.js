import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const API_BASE = `${API_BASE_URL}/api/receptionist`;

export const getAuthHeaders = () => {
    try {
        const sessionString = localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session');
        const session = JSON.parse(sessionString);
        if (session?.token) {
            return { Authorization: `Bearer ${session.token}` };
        }
    } catch (e) {
        console.error("Auth header error:", e);
    }
    return {};
};

export const getReceptionistProfile = async () => {
    const response = await axios.get(`${API_BASE}/profile`, { headers: getAuthHeaders() });
    return response.data;
};

export const updateReceptionistProfile = async (profileData) => {
    const response = await axios.put(`${API_BASE}/profile`, profileData, { headers: getAuthHeaders() });
    return response.data;
};
