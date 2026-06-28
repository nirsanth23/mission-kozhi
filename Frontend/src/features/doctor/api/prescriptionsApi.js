import axios from 'axios';

// Communicates with the backend server to save new prescriptions and fetch pharmacy histories.

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const PRESCRIPTIONS_PATH = '/api/doctor/prescriptions';
const MEDICINES_PATH = '/api/doctor/prescriptions/medicines';

const API_BASE_CANDIDATES = [
  API_BASE_URL,
  ''
].filter((value, index, array) => value !== undefined && value !== null && value !== '' && array.indexOf(value) === index);

if (API_BASE_CANDIDATES.length === 0) API_BASE_CANDIDATES.push('');

const buildUrl = (base, path) => `${base}${path}`;

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};

const isRetryableApiError = (error) => {
  const status = error?.response?.status;

  if (!status) {
    return true;
  }

  return status === 404 || (status >= 500 && status <= 599);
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

  throw lastError || new Error('Unable to connect to doctor prescription API');
};

export const getDoctorMedicines = async (query = '') => {
  const response = await requestDoctorApi((base, headers) => axios.get(buildUrl(base, MEDICINES_PATH), {
    headers: { ...headers },
    params: query ? { query } : {},
    timeout: 5000
  }));

  return Array.isArray(response.data) ? response.data : [];
};

export const createDoctorPrescription = async (payload) => {
  const response = await requestDoctorApi((base, headers) => axios.post(buildUrl(base, PRESCRIPTIONS_PATH), payload, { 
    headers: { ...headers },
    timeout: 8000 
  }));
  return response.data;
};

export const getDoctorPrescriptions = async () => {
  const response = await requestDoctorApi((base, headers) => axios.get(buildUrl(base, PRESCRIPTIONS_PATH), {
    headers: { ...headers },
    timeout: 5000
  }));
  return Array.isArray(response.data) ? response.data : [];
};
