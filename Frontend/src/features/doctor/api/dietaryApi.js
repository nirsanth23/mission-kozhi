import axios from 'axios';

const API_BASE_URL = 'http://localhost:8081/api/doctor/diet-plans';

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};

export const getDoctorDietPlans = async (doctorId) => {
    try {
        const response = await axios.get(`${API_BASE_URL}/doctor/${doctorId}`, {
            headers: getAuthHeader()
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching doctor diet plans:', error);
        throw error;
    }
};

export const saveDietPlan = async (planData) => {
    try {
        const response = await axios.post(API_BASE_URL, planData, {
            headers: getAuthHeader()
        });
        return response.data;
    } catch (error) {
        console.error('Error saving doctor diet plan:', error);
        throw error;
    }
};
