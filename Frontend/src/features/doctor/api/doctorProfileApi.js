import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const PROFILE_PATH = '/api/doctor/profile';

const API_BASE_CANDIDATES = [
  API_BASE_URL,
  ''
].filter((value, index, array) => value !== undefined && value !== null && value !== '' && array.indexOf(value) === index);

if (API_BASE_CANDIDATES.length === 0) API_BASE_CANDIDATES.push('');

const buildUrl = (base, path) => `${base}${path}`;

const isRetryableApiError = (error) => {
  const status = error?.response?.status;
  if (!status) {
    return true;
  }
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

const requestDoctorApi = async (requestFn) => {
  let lastError;
  const headers = getAuthHeader();
  
  for (const baseUrl of API_BASE_CANDIDATES) {
    try {
      return await requestFn(baseUrl, headers);
    } catch (error) {
      lastError = error;
      if (!isRetryableApiError(error)) {
        throw error;
      }
    }
  }
  throw lastError || new Error('Unable to connect to doctor profile API');
};

// Get current doctor's profile
export const getDoctorProfile = async () => {
  const response = await requestDoctorApi((base, headers) => axios.get(buildUrl(base, PROFILE_PATH), {
    headers: { ...headers },
    timeout: 5000
  }));
  return response.data;
};

// Update doctor's profile (name, phone, email, etc.)
export const updateDoctorProfile = async (payload) => {
  const response = await requestDoctorApi((base, headers) => axios.put(buildUrl(base, PROFILE_PATH), payload, {
    headers: { ...headers },
    timeout: 5000
  }));
  return response.data;
};
