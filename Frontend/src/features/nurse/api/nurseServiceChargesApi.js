import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();

const getHeaders = () => {
  const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
  return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
};

export const getServices = async (patientType = '') => {
  const response = await axios.get(`${API_BASE_URL}/api/nurse/service-charges/services`, {
    params: { patientType },
    headers: getHeaders()
  });
  return response.data;
};

export const getMyServiceCharges = async () => {
  const response = await axios.get(`${API_BASE_URL}/api/nurse/service-charges/my`, {
    headers: getHeaders()
  });
  return response.data;
};

export const getScopedPatients = async () => {
  const response = await axios.get(`${API_BASE_URL}/api/nurse/service-charges/patients`, {
    headers: getHeaders()
  });
  return response.data;
};

export const getPatientServiceHistory = async (patientId) => {
  const response = await axios.get(`${API_BASE_URL}/api/nurse/service-charges/history/${patientId}`, {
    headers: getHeaders()
  });
  return response.data;
};

export const createServiceCharge = async (data) => {
  const response = await axios.post(`${API_BASE_URL}/api/nurse/service-charges`, data, {
    headers: getHeaders()
  });
  return response.data;
};

export const createBatchServiceCharges = async (dataList) => {
  const response = await axios.post(`${API_BASE_URL}/api/nurse/service-charges/batch`, dataList, {
    headers: getHeaders()
  });
  return response.data;
};
