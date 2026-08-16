import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const API_PATH = '/api/doctor/patient-visits';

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

const requestPatientVisitApi = async (path) => {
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
      if (!isRetryableApiError(error)) {
        throw error;
      }
    }
  }

  throw lastError || new Error('Unable to connect to patient visits API');
};

const mutatePatientVisitApi = async (method, path, payload) => {
  let lastError;
  const headers = getAuthHeader();

  for (const baseUrl of API_BASE_CANDIDATES) {
    try {
      return await axios({
        method,
        url: buildUrl(baseUrl, path),
        data: payload,
        headers: { ...headers },
        timeout: 8000
      });
    } catch (error) {
      lastError = error;
      if (!isRetryableApiError(error)) {
        throw error;
      }
    }
  }

  throw lastError || new Error('Unable to connect to patient visits API');
};

const formatDisplayDate = (dateString) => {
  if (!dateString) {
    return '-';
  }

  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) {
    return dateString;
  }

  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const formatDisplayTime = (dateString) => {
  if (!dateString) {
    return '-';
  }

  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) {
    return dateString;
  }

  return parsed.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

const mapPatientVisit = (visit) => {
  return {
    visitId: visit?.visitId || visit?.id,
    patientCode: visit?.patientCode,
    doctorCode: visit?.doctorCode,
    visitDate: visit?.visitDate,
    visitDateDisplay: formatDisplayDate(visit?.visitDate),
    visitType: visit?.visitType,
    status: visit?.status,
    notes: visit?.notes || '-',
    createdAt: visit?.createdAt
  };
};

export const getPatientVisits = async (patientCode) => {
  try {
    const response = await requestPatientVisitApi(`${API_PATH}/patient/${patientCode}`);
    return Array.isArray(response.data) ? response.data.map(mapPatientVisit) : [];
  } catch (error) {
    console.error('Error fetching patient visits:', error);
    return [];
  }
};

export const getDoctorVisits = async (doctorCode) => {
  try {
    const response = await requestPatientVisitApi(`${API_PATH}/doctor/${doctorCode}`);
    return Array.isArray(response.data) ? response.data.map(mapPatientVisit) : [];
  } catch (error) {
    console.error('Error fetching doctor visits:', error);
    return [];
  }
};

export const getPatientTimeline = async (patientCode) => {
  try {
    const response = await requestPatientVisitApi(`${API_PATH}/patient/${patientCode}/timeline`);
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error('Error fetching patient timeline:', error);
    return [];
  }
};

export const getDetailedPatientTimeline = async (patientCode) => {
  try {
    const response = await requestPatientVisitApi(`${API_PATH}/patient/${patientCode}/timeline/detailed`);
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error('Error fetching detailed patient timeline:', error);
    return [];
  }
};

export const getPatientDoctorVisits = async (patientCode, doctorCode) => {
  try {
    const response = await requestPatientVisitApi(`${API_PATH}/patient/${patientCode}/doctor/${doctorCode}`);
    return Array.isArray(response.data) ? response.data.map(mapPatientVisit) : [];
  } catch (error) {
    console.error('Error fetching patient-doctor visits:', error);
    return [];
  }
};

export const createConsultationVisit = async (payload) => {
  const response = await mutatePatientVisitApi('post', `${API_PATH}/consultation`, payload);
  return mapPatientVisit(response.data || {});
};

export const saveVisitConsultation = async (visitId, payload) => {
  const response = await mutatePatientVisitApi('put', `${API_PATH}/${visitId}/consultation`, payload);
  return mapPatientVisit(response.data || {});
};

export const addVisitNote = async (visitId, payload) => {
  const response = await mutatePatientVisitApi('post', `${API_PATH}/${visitId}/notes`, payload);
  return response.data;
};

export const getVisitDetails = async (visitId) => {
  const response = await requestPatientVisitApi(`${API_PATH}/${visitId}/details`);
  return response.data || null;
};

export const cancelConsultationVisit = async (visitId) => {
  const response = await mutatePatientVisitApi('post', `${API_PATH}/${visitId}/cancel`, {});
  return response.data;
};
