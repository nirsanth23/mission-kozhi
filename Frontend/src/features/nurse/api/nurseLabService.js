import axios from 'axios';

const API_BASE_URL = '/api/nurse';

export const nurseLabService = {
  /**
   * Request a lab test
   */
  requestLabTest(data) {
    return axios.post(`${API_BASE_URL}/lab/request`, data, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get all lab requests for a patient
   */
  getLabRequestsByPatient(patientId) {
    return axios.get(`${API_BASE_URL}/lab/requests/patient/${patientId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get pending lab requests
   */
  getPendingLabRequests() {
    return axios.get(`${API_BASE_URL}/lab/requests/pending`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get pending lab requests for specific patient
   */
  getPendingLabRequestsByPatient(patientId) {
    return axios.get(`${API_BASE_URL}/lab/requests/pending/${patientId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get urgent lab requests
   */
  getUrgentLabRequests() {
    return axios.get(`${API_BASE_URL}/lab/requests/urgent`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Cancel lab request
   */
  cancelLabRequest(labRequestId) {
    return axios.delete(`${API_BASE_URL}/lab/requests/${labRequestId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get all lab results for a patient
   */
  getLabResultsByPatient(patientId) {
    return axios.get(`${API_BASE_URL}/lab/results/patient/${patientId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get abnormal lab results
   */
  getAbnormalLabResults(patientId) {
    return axios.get(`${API_BASE_URL}/lab/results/abnormal/${patientId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get critical lab results
   */
  getCriticalLabResults(patientId) {
    return axios.get(`${API_BASE_URL}/lab/results/critical/${patientId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get results for specific lab request
   */
  getLabResultsByRequest(labRequestId) {
    return axios.get(`${API_BASE_URL}/lab/results/request/${labRequestId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get test history for a patient
   */
  getTestHistory(patientId, testName) {
    return axios.get(`${API_BASE_URL}/lab/history/${patientId}/${testName}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  }
};

export default nurseLabService;
