import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const APPOINTMENTS_PATH = '/api/doctor/appointments';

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

  throw lastError || new Error('Unable to connect to doctor appointments API');
};

const formatAppointmentTime = (value) => {
  if (!value) {
    return '--:--';
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return '--:--';
  }

  return parsed.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

const mapDoctorAppointment = (appointment) => ({
  id: appointment?.id,
  patientId: appointment?.patientId,
  patientCode: appointment?.patientCode || '',
  name: appointment?.patientName || '-',
  doctorCode: appointment?.doctorCode || '',
  doctorName: appointment?.doctorName || '',
  appointmentDateTime: appointment?.appointmentDateTime || null,
  status: appointment?.status || 'Scheduled',
  time: formatAppointmentTime(appointment?.appointmentDateTime),
  type: appointment?.status || 'Scheduled',
  notes: appointment?.notes || '',
  diagnosis: appointment?.diagnosis || ''
});

export const getDoctorAppointments = async (doctorCode) => {
  const path = doctorCode ? `${APPOINTMENTS_PATH}?doctorCode=${encodeURIComponent(doctorCode)}` : APPOINTMENTS_PATH;
  const response = await requestDoctorApi(path);
  return Array.isArray(response.data) ? response.data.map(mapDoctorAppointment) : [];
};
