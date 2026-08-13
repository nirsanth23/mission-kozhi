import axios from 'axios';

// Communicates with the backend server to handle incoming and outgoing patient referrals.

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const REFERRALS_PATH = '/api/doctor/referrals';
const REFERRAL_DOCTORS_PATH = '/api/doctor/referrals/doctors';
const REFERRAL_INCOMING_PATH = '/api/doctor/referrals/incoming';
const DOCTORS_DIRECTORY_PATH = '/api/doctors';

const API_BASE_CANDIDATES = [
  API_BASE_URL,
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

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (_) {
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

  throw lastError || new Error('Unable to connect to doctor referral API');
};

export const getReferableDoctors = async (query = '') => {
  const response = await requestDoctorApi((base, headers) => axios.get(buildUrl(base, REFERRAL_DOCTORS_PATH), {
    params: query ? { query } : {},
    headers: { ...headers },
    timeout: 5000
  }));

  return Array.isArray(response.data) ? response.data : [];
};

export const createDoctorReferral = async (payload) => {
  const response = await requestDoctorApi((base, headers) => axios.post(buildUrl(base, REFERRALS_PATH), payload, {
    headers: { ...headers },
    timeout: 8000
  }));

  return response.data;
};

export const getIncomingReferrals = async () => {
  const response = await requestDoctorApi((base, headers) => axios.get(buildUrl(base, REFERRAL_INCOMING_PATH), {
    headers: { ...headers },
    timeout: 5000
  }));

  return Array.isArray(response.data) ? response.data : [];
};

export const markReferralSeen = async (id) => {
  const response = await requestDoctorApi((base, headers) => axios.patch(buildUrl(base, `${REFERRALS_PATH}/${id}/seen`), {}, {
    headers: { ...headers },
    timeout: 5000
  }));

  return response.data;
};

export const getDoctorsDirectory = async () => {
  const [referableDoctors, allDoctors] = await Promise.all([
    requestDoctorApi((base, headers) => axios.get(buildUrl(base, REFERRAL_DOCTORS_PATH), {
      headers: { ...headers },
      timeout: 5000
    })).then((response) => (Array.isArray(response.data) ? response.data : [])).catch(() => []),
    requestDoctorApi((base, headers) => axios.get(buildUrl(base, DOCTORS_DIRECTORY_PATH), {
      headers: { ...headers },
      timeout: 5000
    })).then((response) => (Array.isArray(response.data) ? response.data : [])).catch(() => []),
  ]);

  const byCode = {};

  for (const doctor of referableDoctors) {
    if (doctor?.doctorCode && doctor?.doctorName) {
      byCode[doctor.doctorCode] = doctor.doctorName;
    }
  }

  for (const doctor of allDoctors) {
    if (doctor?.doctorId && doctor?.name) {
      byCode[doctor.doctorId] = doctor.name;
    }
  }

  return byCode;
};
