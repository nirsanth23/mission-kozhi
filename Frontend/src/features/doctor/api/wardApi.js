import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const API_PATH = '/api/doctor/ward/patients';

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
      if (!isRetryableApiError(error)) {
        throw error;
      }
    }
  }

  throw lastError || new Error('Unable to connect to doctor ward API');
};

const formatDisplayDate = (value) => {
  if (!value) {
    return 'N/A';
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const mapWardPatient = (patient) => ({
  id: patient?.id ?? 0,
  patientId: patient?.patientId || 'N/A',
  patientName: patient?.patientName || 'N/A',
  ward: patient?.ward || 'N/A',
  room: patient?.room || 'N/A',
  diagnosis: patient?.diagnosis || 'N/A',
  admissionDate: patient?.admissionDate || null,
  admittedOnLabel: formatDisplayDate(patient?.admissionDate),
  status: patient?.status || 'N/A'
});

export const getDoctorWardPatients = async () => {
  const response = await requestDoctorApi(API_PATH);
  return Array.isArray(response.data) ? response.data.map(mapWardPatient) : [];
};
