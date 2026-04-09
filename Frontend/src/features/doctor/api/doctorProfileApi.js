import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const PROFILE_PATH = '/api/doctor/profile';

const API_BASE_CANDIDATES = [
  API_BASE_URL,
  'http://localhost:8082',
  'http://localhost:8081',
  'http://localhost:8080',
  ''
].filter((value, index, array) => value !== undefined && value !== null && array.indexOf(value) === index);

const buildUrl = (base, path) => `${base}${path}`;

const isRetryableApiError = (error) => {
  const status = error?.response?.status;
  if (!status) {
    return true;
  }
  return status === 404 || (status >= 500 && status <= 599);
};

const requestDoctorApi = async (requestFn) => {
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
  throw lastError || new Error('Unable to connect to doctor profile API');
};

// Get current doctor's profile
export const getDoctorProfile = async () => {
  const response = await requestDoctorApi((base) => axios.get(buildUrl(base, PROFILE_PATH), {
    timeout: 5000
  }));
  return response.data;
};

// Update doctor's profile (name, phone, email, etc.)
export const updateDoctorProfile = async (payload) => {
  const response = await requestDoctorApi((base) => axios.put(buildUrl(base, PROFILE_PATH), payload, {
    timeout: 5000
  }));
  return response.data;
};
