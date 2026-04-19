import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081').trim();
const PROFILE_PATH = '/api/nurse/profile';

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};

export const getNurseProfile = async () => {
    const headers = getAuthHeader();
    const response = await axios.get(`${API_BASE_URL}${PROFILE_PATH}`, {
        headers,
        timeout: 5000
    });
    return response.data;
};
