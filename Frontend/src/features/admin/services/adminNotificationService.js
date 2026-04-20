import axios from 'axios';

const API_URL = "http://localhost:8081/api/admin/notifications";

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
