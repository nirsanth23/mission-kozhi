import axios from 'axios';

const API_URL = "/api/admin/notifications";

export const getNotifications = async () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    const res = await axios.get(API_URL, {
        headers: { Authorization: `Bearer ${session?.token}` }
    });
    return res.data;
};

export const getUnreadNotifications = async () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    const res = await axios.get(`${API_URL}/unread`, {
        headers: { Authorization: `Bearer ${session?.token}` }
    });
    return res.data;
};

export const markAsRead = async (id) => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    await axios.put(`${API_URL}/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${session?.token}` }
    });
};

export const markAllAsRead = async () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    await axios.put(`${API_URL}/mark-all-read`, {}, {
        headers: { Authorization: `Bearer ${session?.token}` }
    });
};

export const createNotification = async (notification) => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    const res = await axios.post(API_URL, notification, {
        headers: { Authorization: `Bearer ${session?.token}` }
    });
    return res.data;
};
