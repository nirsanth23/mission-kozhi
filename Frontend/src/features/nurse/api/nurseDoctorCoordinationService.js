import axios from 'axios';

const API_BASE_URL = '/api/nurse';

export const nurseDoctorCoordinationService = {
  /**
   * Send message from nurse to doctor
   */
  sendMessage(data) {
    return axios.post(`${API_BASE_URL}/coordination/message`, data, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get all messages for a patient
   */
  getPatientConversation(patientId) {
    return axios.get(`${API_BASE_URL}/coordination/messages/patient/${patientId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get unread messages for nurse
   */
  getUnreadMessages(recipientId) {
    return axios.get(`${API_BASE_URL}/coordination/messages/unread/${recipientId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Mark message as read
   */
  markMessageAsRead(messageId) {
    return axios.put(
      `${API_BASE_URL}/coordination/messages/${messageId}/read`,
      {},
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      }
    );
  },

  /**
   * Get urgent messages for nurse
   */
  getUrgentMessages(nurseId) {
    return axios.get(`${API_BASE_URL}/coordination/messages/urgent/${nurseId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Request patient transfer with doctor approval
   */
  requestTransferApproval(data) {
    return axios.post(`${API_BASE_URL}/coordination/transfer-approval`, data, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get pending transfers for doctor
   */
  getPendingTransfersForDoctor(doctorId) {
    return axios.get(`${API_BASE_URL}/coordination/transfers/pending/${doctorId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Approve transfer
   */
  approveTransfer(transferApprovalId, comments) {
    return axios.put(
      `${API_BASE_URL}/coordination/transfers/${transferApprovalId}/approve?comments=${encodeURIComponent(comments)}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      }
    );
  },

  /**
   * Reject transfer
   */
  rejectTransfer(transferApprovalId, reason, comments) {
    return axios.put(
      `${API_BASE_URL}/coordination/transfers/${transferApprovalId}/reject?reason=${encodeURIComponent(reason)}&comments=${encodeURIComponent(comments)}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      }
    );
  },

  /**
   * Complete transfer
   */
  completeTransfer(transferApprovalId) {
    return axios.put(
      `${API_BASE_URL}/coordination/transfers/${transferApprovalId}/complete`,
      {},
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      }
    );
  },

  /**
   * Get transfer history for patient
   */
  getTransferHistoryForPatient(patientId) {
    return axios.get(`${API_BASE_URL}/coordination/transfers/history/${patientId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  },

  /**
   * Get transfer history for nurse
   */
  getTransferHistoryForNurse(nurseId) {
    return axios.get(`${API_BASE_URL}/coordination/transfers/nurse/${nurseId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
  }
};

export default nurseDoctorCoordinationService;
