import axios from 'axios';

const API_BASE_URL = '/api/nurse';

export const nurseMarService = {
  /**
   * Get all medications for a patient
   */
  getMedicationsByPatient(patientId) {
    return axios.get(`${API_BASE_URL}/mar/patient/${patientId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get medications administered by a nurse
   */
  getMedicationsByNurse(nurseId) {
    return axios.get(`${API_BASE_URL}/mar/nurse/${nurseId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Record medication administration
   */
  recordMedication(data) {
    return axios.post(`${API_BASE_URL}/mar/record`, data, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Hold medication
   */
  holdMedication(medAdminId, reason) {
    return axios.put(
      `${API_BASE_URL}/mar/${medAdminId}/hold?reason=${encodeURIComponent(reason)}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      }
    );
  },

  /**
   * Refuse medication
   */
  refuseMedication(medAdminId, reason) {
    return axios.put(
      `${API_BASE_URL}/mar/${medAdminId}/refuse?reason=${encodeURIComponent(reason)}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      }
    );
  },

  /**
   * Update side effects
   */
  updateSideEffects(medAdminId, sideEffects) {
    return axios.put(
      `${API_BASE_URL}/mar/${medAdminId}/side-effects?sideEffects=${encodeURIComponent(sideEffects)}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      }
    );
  },

  /**
   * Get medication history for a specific medication
   */
  getMedicationHistory(patientId, medicationId) {
    return axios.get(`${API_BASE_URL}/mar/history/${patientId}/${medicationId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  }
};

export default nurseMarService;
