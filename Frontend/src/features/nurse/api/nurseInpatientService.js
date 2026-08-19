import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();

const getHeaders = () => {
  const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
  return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
};

export const nurseInpatientService = {
  // ─── INPATIENTS (from Receptionist) ───
  getInpatients: async () => {
    try {
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const nurseId = session?.username || '';
      // Use the filtered endpoint for nurses
      const response = await axios.get(`${API_BASE_URL}/api/nurse/patients?nurseId=${nurseId}`, { headers: getHeaders() });
      
      // Map the DTO fields back to what the component expects if necessary
      // NursePatientResponseDto uses room/bed, Inpatient uses ward/room
      return response.data.map(p => ({
        id: p.id,
        patientId: p.patientId,
        patientName: p.patientName,
        ward: p.room, // Map DTO room to ward
        room: p.bed,  // Map DTO bed to room
        status: p.status,
        diagnosis: p.diagnosis
      }));
    } catch (error) {
      console.error('Error fetching inpatients:', error);
      return [];
    }
  },

  getOutpatients: async () => {
    try {
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const nurseId = session?.username || '';
      const response = await axios.get(`${API_BASE_URL}/api/nurse/outpatients-list?nurseId=${nurseId}`, { headers: getHeaders() });
      
      // Map to consistent format
      return response.data.map(p => ({
        patientId: p.patientId,
        name: p.patientName,
        gender: p.gender,
        age: p.age
      }));
    } catch (error) {
      console.error('Error fetching outpatients:', error);
      return [];
    }
  },

  // ─── VISITS ───
  getVisitsByPatient: async (patientId) => {
    try {
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const nurseId = session?.username || '';
      const response = await axios.get(`${API_BASE_URL}/api/nurse/inpatient/visits/patient/${patientId}?nurseId=${nurseId}`, { headers: getHeaders() });
      return response.data;
    } catch (error) {
      console.error('Error fetching visits:', error);
      return [];
    }
  },

  getVisitsByNurse: async (nurseId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/nurse/inpatient/visits/nurse/${nurseId}`, { headers: getHeaders() });
      return response.data;
    } catch (error) {
      console.error('Error fetching visits:', error);
      return [];
    }
  },

  addVisit: async (visitData) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/nurse/inpatient/visits`, visitData, { headers: getHeaders() });
      return response.data;
    } catch (error) {
      console.error('Error adding visit:', error);
      throw error;
    }
  },

  deleteVisit: async (visitId) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/nurse/inpatient/visits/${visitId}`, { headers: getHeaders() });
    } catch (error) {
      console.error('Error deleting visit:', error);
      throw error;
    }
  },

  // ─── EXTRA SERVICES ───
  getServicesByPatient: async (patientId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/nurse/inpatient/services/patient/${patientId}`, { headers: getHeaders() });
      return response.data;
    } catch (error) {
      console.error('Error fetching services:', error);
      return [];
    }
  },

  getServicesByNurse: async (nurseId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/nurse/inpatient/services/nurse/${nurseId}`, { headers: getHeaders() });
      return response.data;
    } catch (error) {
      console.error('Error fetching services:', error);
      return [];
    }
  },

  addService: async (serviceData) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/nurse/inpatient/services`, serviceData, { headers: getHeaders() });
      return response.data;
    } catch (error) {
      console.error('Error adding service:', error);
      throw error;
    }
  },

  deleteService: async (serviceId) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/nurse/inpatient/services/${serviceId}`, { headers: getHeaders() });
    } catch (error) {
      console.error('Error deleting service:', error);
      throw error;
    }
  },

  // ─── SERVICE TYPES (pricing from admin) ───
  getServiceTypes: async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/nurse/inpatient/service-types`, { headers: getHeaders() });
      return response.data;
    } catch (error) {
      console.error('Error fetching service types:', error);
      return [];
    }
  },

  // ─── BILLING ───
  getBillingBreakdown: async (patientId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/nurse/inpatient/billing/${patientId}`, { headers: getHeaders() });
      return response.data;
    } catch (error) {
      console.error('Error fetching billing:', error);
      return null;
    }
  },

  reAdmitInpatient: async (id) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/inpatient/${id}/re-admit`, {}, { headers: getHeaders() });
      return response.data;
    } catch (error) {
      console.error('Error re-admitting patient:', error);
      throw error;
    }
  },

  dischargeInpatient: async (id) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/inpatient/${id}/discharge`, {}, { headers: getHeaders() });
      return response.data;
    } catch (error) {
      console.error('Error discharging patient:', error);
      throw error;
    }
  },

  updateDischargeDate: async (id, dischargeDate) => {
    try {
      const response = await axios.patch(`${API_BASE_URL}/api/inpatient/${id}/discharge-date`, { dischargeDate }, { headers: getHeaders() });
      return response.data;
    } catch (error) {
      console.error('Error updating discharge date:', error);
      throw error;
    }
  }
};
