import axios from 'axios';

const API_BASE = '/api/receptionist/notifications';

const getAuthHeaders = () => {
    try {
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    } catch {
        return {};
    }
};

export const getReceptionistNotifications = async () => {
    const res = await axios.get(API_BASE, { headers: getAuthHeaders() });
    return res.data;
};

export const getUnreadReceptionistNotifications = async () => {
    const res = await axios.get(`${API_BASE}/unread`, { headers: getAuthHeaders() });
    return res.data;
};

export const getUnreadReceptionistNotificationCount = async () => {
    const res = await axios.get(`${API_BASE}/unread-count`, { headers: getAuthHeaders() });
    return res.data?.count || 0;
};

export const markReceptionistNotificationRead = async (id) => {
    const res = await axios.put(`${API_BASE}/${id}/read`, {}, { headers: getAuthHeaders() });
    return res.data;
};

export const markAllReceptionistNotificationsRead = async () => {
    const res = await axios.put(`${API_BASE}/mark-all-read`, {}, { headers: getAuthHeaders() });
    return res.data;
};

export const createReceptionistNotification = async (notification) => {
    const res = await axios.post(API_BASE, notification, { headers: getAuthHeaders() });
    return res.data;
};

export const deleteReceptionistNotification = async (id) => {
    const res = await axios.delete(`${API_BASE}/${id}`, { headers: getAuthHeaders() });
    return res.data;
};
