import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const API_PATH = '/api/doctor/observations';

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

const requestApi = async (path) => {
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

  throw lastError || new Error('Unable to connect to observations API');
};

const mapObservation = (obs) => {
  return {
    observationId: obs?.observationId || obs?.id,
    visitId: obs?.visitId,
    observationType: obs?.observationType || obs?.type,
    observationDate: obs?.observationDate || obs?.createdAt || obs?.recordedAt,
    observationDetails: obs?.observationDetails || obs?.details || obs?.notes,
    doctorName: obs?.doctorName || obs?.doctor?.name,
    bloodPressure: obs?.bloodPressure || null,
    heartRate: obs?.heartRate || null,
    temperature: obs?.temperature || null,
    weight: obs?.weight || null,
    respiratoryRate: obs?.respiratoryRate || null,
    oxygenSaturation: obs?.oxygenSaturation || null,
    glucose: obs?.glucose || null,
    notes: obs?.notes || null,
    recordedAt: obs?.recordedAt,
    createdAt: obs?.createdAt
  };
};

export const getObservationsByVisit = async (visitId) => {
  try {
    const response = await requestApi(`${API_PATH}/visit/${visitId}`);
    return Array.isArray(response.data) ? response.data.map(mapObservation) : [];
  } catch (error) {
    console.error('Error fetching observations by visit:', error);
    return [];
  }
};

export const getObservationsByPatient = async (patientCode) => {
  try {
    const response = await requestApi(`${API_PATH}/patient/${patientCode}`);
    return Array.isArray(response.data) ? response.data.map(mapObservation) : [];
  } catch (error) {
    console.error('Error fetching observations by patient:', error);
    return [];
  }
};

export const getLatestObservationByVisit = async (visitId) => {
  try {
    const response = await requestApi(`${API_PATH}/visit/${visitId}/latest`);
    return response.data ? mapObservation(response.data) : null;
  } catch (error) {
    console.error('Error fetching latest observation:', error);
    return null;
  }
};
