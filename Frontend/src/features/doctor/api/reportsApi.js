import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const API_PATH = '/api/doctor/reports';

const API_BASE_CANDIDATES = [
  API_BASE_URL,
  'http://localhost:8082',
  'http://localhost:8081',
  'http://localhost:8081',
  ''
].filter((value, index, array) => value !== undefined && value !== null && array.indexOf(value) === index);

const buildUrl = (base, path) => `${base}${path}`;

const isRetryableApiError = (error) => {
  const status = error?.response?.status;
  if (!status) return true;
  return status === 404 || (status >= 500 && status <= 599);
};

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};

const requestDoctorApi = async (path) => {
  let lastError;
  const headers = getAuthHeader();
  for (const baseUrl of API_BASE_CANDIDATES) {
    try {
      return await axios.get(buildUrl(baseUrl, path), { 
        headers: { ...headers },
        timeout: 5000 
      });
    } catch (error) {
      lastError = error;
      if (!isRetryableApiError(error)) throw error;
    }
  }
  throw lastError || new Error('Unable to connect to doctor reports API');
};

export const getDoctorReports = async () => {
  const response = await requestDoctorApi(API_PATH);
  return Array.isArray(response.data) ? response.data : [];
};
