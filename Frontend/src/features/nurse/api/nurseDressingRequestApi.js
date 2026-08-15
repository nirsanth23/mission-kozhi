import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export const getAuthHeaders = () => {
    try {
        const sessionString = localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session');
        if (!sessionString) return {};
        const session = JSON.parse(sessionString);
        if (session && session.token) {
            return { Authorization: `Bearer ${session.token}` };
        }
    } catch (e) {
        console.error("Error getting auth headers:", e);
    }
    return {};
};

export const getOutpatientDressingRequests = async (roomName) => {
    try {
        const response = await axios.get(`${API_BASE_URL}/api/nurse/dressing-requests/outpatient`, {
            headers: getAuthHeaders(),
            params: { roomName }
        });
        return response.data;
    } catch (error) {
        console.error("Error fetching outpatient dressing requests:", error);
        throw error;
    }
};

export const updateDressingRequestStatus = async (id, status) => {
    try {
        const response = await axios.put(`${API_BASE_URL}/api/nurse/dressing-requests/${id}/status`, null, {
            headers: getAuthHeaders(),
            params: { status }
        });
        return response.data;
    } catch (error) {
        console.error("Error updating dressing request status:", error);
        throw error;
    }
};
