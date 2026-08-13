import axios from 'axios';

const API_BASE_URL = 'http://localhost:8081/api/doctor/inpatients';

export const admitToWard = async (inpatientData) => {
    try {
        const response = await axios.post(`${API_BASE_URL}/admit`, inpatientData);
        return response.data;
    } catch (error) {
        console.error('Error admitting patient to ward:', error);
        throw error;
    }
};

export const dischargePatient = async (patientId, visitId) => {
    try {
        const url = visitId ? `${API_BASE_URL}/${patientId}/discharge?visitId=${visitId}` : `${API_BASE_URL}/${patientId}/discharge`;
        const response = await axios.post(url);
        return response.data;
    } catch (error) {
        console.error('Error discharging patient:', error);
        throw error;
    }
};
