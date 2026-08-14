import axios from 'axios';

const API_BASE_URL = 'http://localhost:8081/api/doctor/inpatients';

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};

export const admitToWard = async (inpatientData) => {
    try {
        const response = await axios.post(`${API_BASE_URL}/admit`, inpatientData, {
            headers: getAuthHeader()
        });
        return response.data;
    } catch (error) {
        console.error('Error admitting patient to ward:', error);
        throw error;
    }
};

export const dischargePatient = async (patientId, visitId) => {
    try {
        const url = visitId ? `${API_BASE_URL}/${patientId}/discharge?visitId=${visitId}` : `${API_BASE_URL}/${patientId}/discharge`;
        const response = await axios.post(url, null, {
            headers: getAuthHeader()
        });
        return response.data;
    } catch (error) {
        console.error('Error discharging patient:', error);
        throw error;
    }
};

export const getDoctorRoster = async (doctorId) => {
    try {
        const response = await axios.get(`${API_BASE_URL}/doctor/${doctorId}`, {
            headers: getAuthHeader()
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching doctor roster:', error);
        throw error;
    }
};
