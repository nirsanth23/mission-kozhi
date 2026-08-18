import axios from 'axios';

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch {
    return {};
  }
};

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081').trim();

export const addClinicalNote = async (patientCode, noteData) => {
  const response = await axios.post(`${API_BASE_URL}/api/clinical-notes/patient/${patientCode}`, noteData, {
    headers: getAuthHeader(),
  });
  return response.data;
};
