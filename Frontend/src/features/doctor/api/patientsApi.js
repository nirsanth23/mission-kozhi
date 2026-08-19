import axios from 'axios';

// Communicates with the backend server to retrieve patient records and search for individuals.

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const API_PATH = '/api/doctor/patients';

const API_BASE_CANDIDATES = [
  API_BASE_URL,
  ''
].filter((value, index, array) => value !== undefined && value !== null && value !== '' && array.indexOf(value) === index);

if (API_BASE_CANDIDATES.length === 0) API_BASE_CANDIDATES.push('');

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
    month: 'long',
    year: 'numeric'
  });
};

const mapDoctorPatient = (patient) => {
  const numericId = patient?.id ?? 0;

  return {
    id: numericId,
    patientCode: patient?.patientCode || `P${String(numericId).padStart(3, '0')}`,
    name: patient?.name || 'N/A',
    fullName: patient?.name || 'N/A',
    nic: patient?.nic || 'N/A',
    mobileNumber: patient?.mobileNumber || 'N/A',
    dateOfBirth: patient?.dateOfBirth || null,
    admittedOn: patient?.admittedOn || null,
    dobLabel: formatDisplayDate(patient?.dateOfBirth),
    admittedOnLabel: formatDisplayDate(patient?.admittedOn),
    email: patient?.email || 'N/A',
    sex: patient?.gender || 'N/A',
    age: patient?.age || 'N/A',
    blood: patient?.bloodType || 'N/A',
    status: 'Active',
    department: patient?.department || 'General',
    ward: patient?.ward || 'ICU',
    registeredDate: formatDisplayDate(patient?.registeredDate),
    appointments: Number.isFinite(patient?.appointments) ? patient.appointments : 0,
    bedNumber: patient?.bedNumber || 'N/A',
    isInpatient: patient?.isInpatient || false
  };
};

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

  throw lastError || new Error('Unable to connect to doctor patient API');
};

export const getDoctorPatients = async (filterByMyWard = false) => {
  const path = filterByMyWard ? `${API_PATH}?filter=true` : API_PATH;
  const response = await requestDoctorApi(path);
  return Array.isArray(response.data) ? response.data.map(mapDoctorPatient) : [];
};

export const getDoctorPatient = async (id) => {
  const response = await requestDoctorApi(`${API_PATH}/${id}`);
  return mapDoctorPatient(response.data);
};

export const getDoctorEmergencyPatients = async () => {
  const path = `${API_PATH}/emergency`;
  const response = await requestDoctorApi(path);
  return Array.isArray(response.data) ? response.data.map(mapDoctorPatient) : [];
};

export const getAllRegisteredPatients = async () => {
  const response = await requestDoctorApi('/api/patients/all');
  return Array.isArray(response.data) ? response.data.map(p => ({
    patientCode: p.patientId || p.patientCode,
    name: p.name
  })) : [];
};

export const updatePatientAllergies = async (patientCode, allergies) => {
  // API_BASE_CANDIDATES[0] is '' when VITE_API_BASE_URL is unset, which is the correct same-origin
  // relative path -- the previous `||` fallback treated that empty string as missing and sent the
  // request to the user's own machine, breaking this call in any deployed environment.
  const response = await axios.post(buildUrl(API_BASE_CANDIDATES[0], `/api/allergies/patient/${patientCode}`), { allergies }, {
    headers: getAuthHeader(),
  });
  return response.data;
};
