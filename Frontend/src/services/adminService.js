import axios from "axios";

const API_BASE = "/api/admin";

const adminAxios = axios.create();

// Add interceptor to include Authorization header
adminAxios.interceptors.request.use(
  (config) => {
    try {
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
      if (session?.token) {
        config.headers.Authorization = `Bearer ${session.token}`;
      }
    } catch (e) {
      // Ignored
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add response interceptor to handle 401 Unauthorized
adminAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('hms_session');
      sessionStorage.removeItem('hms_session');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Report endpoints
export const getAllReports = () => adminAxios.get(`${API_BASE}/reports`);
export const getBillingDashboardStats = () => adminAxios.get(`${API_BASE}/billing/dashboard`);
export const getBillingInvoices = (params) => adminAxios.get(`${API_BASE}/billing/invoices`, { params });
export const createBillingInvoice = (data) => adminAxios.post(`${API_BASE}/billing/invoices`, data);
export const getBillingTransactions = (page = 0, size = 10) => adminAxios.get(`${API_BASE}/billing/transactions`, { params: { page, size } });
export const getInvoiceById = (id) => adminAxios.get(`${API_BASE}/billing/invoices/${id}`);
export const updateBillingDetails = (id, data) => adminAxios.put(`${API_BASE}/billing/invoices/${id}`, data);
export const lockInvoice = (id) => adminAxios.put(`${API_BASE}/billing/invoices/${id}/lock`);
export const processPayment = (id, data) => adminAxios.post(`${API_BASE}/billing/invoices/${id}/payment`, data);
export const processRefund = (id, data, reason) => adminAxios.post(`${API_BASE}/billing/invoices/${id}/refund`, data, { params: { reason } });
export const getBillingReceipt = (transactionId) => adminAxios.get(`${API_BASE}/billing/transactions/${transactionId}/receipt`);

// Insurance & Claims Endpoints
export const getInsuranceClaimsDashboard = () => adminAxios.get(`${API_BASE}/insurance-claims/dashboard`);
export const getInsuranceClaims = (params) => adminAxios.get(`${API_BASE}/insurance-claims/claims`, { params });
export const getInsuranceClaimById = (id) => adminAxios.get(`${API_BASE}/insurance-claims/claims/${id}`);
export const createInsuranceClaim = (payload) => adminAxios.post(`${API_BASE}/insurance-claims/claims`, payload);
export const updateInsuranceClaim = (id, payload) => adminAxios.put(`${API_BASE}/insurance-claims/claims/${id}`, payload);
export const submitInsuranceClaim = (id) => adminAxios.put(`${API_BASE}/insurance-claims/claims/${id}/submit`);
export const reviewInsuranceClaim = (id, payload) => adminAxios.put(`${API_BASE}/insurance-claims/claims/${id}/review`, payload);
export const approveInsuranceClaim = (id, payload) => adminAxios.put(`${API_BASE}/insurance-claims/claims/${id}/approve`, payload);
export const rejectInsuranceClaim = (id, payload) => adminAxios.put(`${API_BASE}/insurance-claims/claims/${id}/reject`, payload);
export const settleInsuranceClaim = (id) => adminAxios.put(`${API_BASE}/insurance-claims/claims/${id}/settle`);
export const cancelInsuranceClaim = (id) => adminAxios.put(`${API_BASE}/insurance-claims/claims/${id}/cancel`);
export const validateInsuranceEligibility = (payload) => adminAxios.post(`${API_BASE}/insurance-claims/eligibility/validate`, payload);

export const getReportById = (id) => adminAxios.get(`${API_BASE}/reports/${id}`);

// Ward management endpoints
export const getAllWards = () => adminAxios.get(`${API_BASE}/wards`);
export const getWardById = (id) => adminAxios.get(`${API_BASE}/wards/${id}`);
export const createWard = (data) => adminAxios.post(`${API_BASE}/wards`, data);
export const updateWard = (id, data) => adminAxios.put(`${API_BASE}/wards/${id}`, data);
export const deleteWard = (id) => adminAxios.delete(`${API_BASE}/wards/${id}`);
export const reactivateWard = (id) => adminAxios.put(`${API_BASE}/wards/${id}/reactivate`);

// Bed and room assignment endpoints
export const getAllBeds = () => adminAxios.get(`${API_BASE}/beds`);
export const getBedById = (id) => adminAxios.get(`${API_BASE}/beds/${id}`);
export const createBed = (data) => adminAxios.post(`${API_BASE}/beds`, data);
export const updateBed = (id, data) => adminAxios.put(`${API_BASE}/beds/${id}`, data);
export const deleteBed = (id) => adminAxios.delete(`${API_BASE}/beds/${id}`);
export const reactivateBed = (id) => adminAxios.put(`${API_BASE}/beds/${id}/reactivate`);
export const assignBed = (id, data) => adminAxios.post(`${API_BASE}/beds/${id}/assign`, data);
export const getNextRoomNumber = (wardName) => adminAxios.get(`${API_BASE}/beds/next-number/${encodeURIComponent(wardName)}`);

// Department Room Endpoints
export const getDepartmentRooms = (id) => adminAxios.get(`${API_BASE}/settings/departments/${id}/rooms`);
export const createDepartmentRoom = (id, data) => adminAxios.post(`${API_BASE}/settings/departments/${id}/rooms`, data);
export const getNextRoomNumberForDepartment = (id) => adminAxios.get(`${API_BASE}/settings/departments/${id}/rooms/next-number`);

// Doctor metadata endpoints
export const getSpecializations = () => adminAxios.get(`/api/doctors/specializations`);
export const getAllDoctors = () => adminAxios.get(`/api/doctors`);

// OTP generation and verification endpoints
export const sendOtp = async (email) => {
  const response = await adminAxios.post(`${API_BASE}/otp/send`, { email });
  return response.data;
};

export const verifyOtp = async (email, otp) => {
  const response = await adminAxios.post(`${API_BASE}/otp/verify`, { email, otp });
  return response.data;
};

// User registration and listing endpoints
export const registerUser = async (userData) => {
  const response = await adminAxios.post(`${API_BASE}/users/register`, userData);
  return response.data;
};

export const getAllNurses = async (search = "") => {
  const response = await adminAxios.get(`${API_BASE}/nurses?search=${search}`);
  return response.data;
};

export const getAllPharmacists = async (search = "") => {
  const response = await adminAxios.get(`${API_BASE}/pharmacists?search=${search}`);
  return response.data;
};

// Dashboard statistics and general data endpoints
export const getAllInpatients = async () => {
  const response = await adminAxios.get(`/api/inpatient`);
  return response.data;
};

export const getLabDashboardStats = async () => {
  const response = await adminAxios.get(`/api/lab/dashboard`);
  return response.data;
};

export const getAllMedicines = async () => {
  const response = await adminAxios.get(`/api/medicines`);
  return response.data;
};

export const getAllMedicineGroups = async () => {
  const response = await adminAxios.get(`/api/medicine-groups`);
  return response.data;
};

export const addPharmacyMedicineStockBatch = async (id, batchData) => {
  const response = await adminAxios.post(`/api/medicines/${id}/stock`, batchData);
  return response.data;
};

export const updatePharmacyMedicineStockBatch = async (id, stockId, batchData) => {
  const response = await adminAxios.put(`/api/medicines/${id}/stock/${stockId}`, batchData);
  return response.data;
};

export const deletePharmacyMedicineStockBatch = async (id, stockId, reason) => {
  const response = await adminAxios.delete(`/api/medicines/${id}/stock/${stockId}`, {
    params: reason ? { reason } : {}
  });
  return response.data;
};

export const updatePharmacyMedicine = async (id, data) => {
  const response = await adminAxios.put(`/api/medicines/${id}`, data);
  return response.data;
};

export const getAllLabTechnicians = async (search = "") => {
  const response = await adminAxios.get(`${API_BASE}/lab-technicians?search=${search}`);
  return response.data;
};

export const getAllReceptionists = async (search = "") => {
  const response = await adminAxios.get(`${API_BASE}/receptionists?search=${search}`);
  return response.data;
};

// User profile management endpoints
export const getUserById = async (id, role = "Doctor") => {
  const response = await adminAxios.get(`${API_BASE}/users/${id}?role=${encodeURIComponent(role)}`);
  return response.data;
};

export const updateUserStatus = async (id, status, role = "Doctor") => {
  const response = await adminAxios.patch(`${API_BASE}/users/${id}/status`, { status, role });
  return response.data;
};

export const toggleUserMfa = async (id, enabled, role = "Doctor") => {
  const response = await adminAxios.patch(`${API_BASE}/users/${id}/mfa`, { mfaEnabled: enabled, role });
  return response.data;
};

// File upload endpoints
export const uploadFile = async (file, type) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("type", type);

  const response = await adminAxios.post(`${API_BASE}/uploads`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const updateUserProfile = async (id, data) => {
  const response = await adminAxios.put(`${API_BASE}/users/${id}`, data);
  return response.data;
};

export const sendPasswordResetLink = async (id, role) => {
  const response = await adminAxios.post(`${API_BASE}/users/${id}/send-password-reset`, null, {
    params: { role }
  });
  return response.data;
};

// Admin Inventory management endpoints
export const getAllInventoryItems = async () => {
  const response = await adminAxios.get(`${API_BASE}/inventory`);
  return response.data;
};

export const createInventoryItem = async (data) => {
  const response = await adminAxios.post(`${API_BASE}/inventory`, data);
  return response.data;
};

export const updateInventoryItem = async (id, data) => {
  const response = await adminAxios.put(`${API_BASE}/inventory/${id}`, data);
  return response.data;
};

export const deleteInventoryItem = async (id) => {
  const response = await adminAxios.delete(`${API_BASE}/inventory/${id}`);
  return response.data;
};

export const addInventoryItemStockBatch = async (id, batchData) => {
  const response = await adminAxios.post(`${API_BASE}/inventory/${id}/batches`, batchData);
  return response.data;
};

export const deleteInventoryItemStockBatch = async (id, batchId) => {
  const response = await adminAxios.delete(`${API_BASE}/inventory/${id}/batches/${batchId}`);
  return response.data;
};

export const updateInventoryItemStockBatch = async (id, batchId, batchData) => {
  const response = await adminAxios.put(`${API_BASE}/inventory/${id}/batches/${batchId}`, batchData);
  return response.data;
};

export const mergeInventoryItemReturnBatch = async (id, batchId) => {
  const response = await adminAxios.post(`${API_BASE}/inventory/${id}/batches/${batchId}/merge-return`);
  return response.data;
};

// Admin Inventory Medicine endpoints
export const getAdminInventoryMedicines = async () => {
  const response = await adminAxios.get(`${API_BASE}/inventory-medicines`);
  return response.data;
};

export const createAdminInventoryMedicine = async (data) => {
  const response = await adminAxios.post(`${API_BASE}/inventory-medicines`, data);
  return response.data;
};

export const updateAdminInventoryMedicine = async (id, data) => {
  const response = await adminAxios.put(`${API_BASE}/inventory-medicines/${id}`, data);
  return response.data;
};

export const deleteAdminInventoryMedicine = async (id) => {
  const response = await adminAxios.delete(`${API_BASE}/inventory-medicines/${id}`);
  return response.data;
};

export const transferAdminInventoryMedicineToPharmacy = async (id, quantity, user = "Admin (Stock Transfer)") => {
  const response = await adminAxios.post(`${API_BASE}/inventory-medicines/${id}/transfer`, { quantity, user });
  return response.data;
};

export const addAdminInventoryMedicineStockBatch = async (id, batchData) => {
  const response = await adminAxios.post(`${API_BASE}/inventory-medicines/${id}/batches`, batchData);
  return response.data;
};

export const deleteAdminInventoryMedicineStockBatch = async (id, batchId) => {
  const response = await adminAxios.delete(`${API_BASE}/inventory-medicines/${id}/batches/${batchId}`);
  return response.data;
};

// Admin Blood Bank management endpoints
export const getAllBloodUnits = async () => {
  const response = await adminAxios.get(`${API_BASE}/blood-units`);
  return response.data;
};

export const createBloodUnit = async (data) => {
  const response = await adminAxios.post(`${API_BASE}/blood-units`, data);
  return response.data;
};

export const updateBloodUnit = async (id, data) => {
  const response = await adminAxios.put(`${API_BASE}/blood-units/${id}`, data);
  return response.data;
};

export const deleteBloodUnit = async (id, reason) => {
  const response = await adminAxios.delete(`${API_BASE}/blood-units/${id}`, {
    params: { reason }
  });
  return response.data;
};

export const getBloodUnitById = async (id) => {
  const response = await adminAxios.get(`${API_BASE}/blood-units/${id}`);
  return response.data;
};

export const getAllDonors = async () => {
  const response = await adminAxios.get(`${API_BASE}/donors`);
  return response.data;
};

export const registerDonor = async (data) => {
  const response = await adminAxios.post(`${API_BASE}/donors`, data);
  return response.data;
};

export const updateDonor = async (id, data) => {
  const response = await adminAxios.put(`${API_BASE}/donors/${id}`, data);
  return response.data;
};

export const deleteDonor = async (id) => {
  const response = await adminAxios.delete(`${API_BASE}/donors/${id}`);
  return response.data;
};

export const getAllBloodRequests = async () => {
  const response = await adminAxios.get(`${API_BASE}/blood-requests`);
  return response.data;
};

export const createBloodRequest = async (data) => {
  const response = await adminAxios.post(`${API_BASE}/blood-requests`, data);
  return response.data;
};

export const updateBloodRequestStatus = async (id, status, rejectionReason = null) => {
  const response = await adminAxios.put(`${API_BASE}/blood-requests/${id}/status`, { status, rejectionReason });
  return response.data;
};

// Admin Assets management endpoints
export const getAllAssets = async () => {
  const response = await adminAxios.get(`${API_BASE}/assets`);
  return response.data;
};

export const getAllAssetLogs = async () => {
  const response = await adminAxios.get(`${API_BASE}/assets/logs`);
  return response.data;
};

export const createAssetLog = async (data) => {
  const response = await adminAxios.post(`${API_BASE}/assets/logs`, data);
  return response.data;
};

export const createAsset = async (data) => {
  const response = await adminAxios.post(`${API_BASE}/assets`, data);
  return response.data;
};

export const updateAsset = async (id, data) => {
  const response = await adminAxios.put(`${API_BASE}/assets/${id}`, data);
  return response.data;
};

export const deleteAsset = async (id, reason) => {
  const response = await adminAxios.delete(`${API_BASE}/assets/${id}`, {
    params: reason ? { reason } : {}
  });
  return response.data;
};

export const getAllDisposals = async () => {
  const response = await adminAxios.get(`${API_BASE}/disposals`);
  return response.data;
};

export const deleteDisposalRecord = async (id) => {
  const response = await adminAxios.delete(`${API_BASE}/disposals/${id}`);
  return response.data;
};

export const restockDisposalRecord = async (id) => {
  const response = await adminAxios.post(`${API_BASE}/disposals/${id}/restock`);
  return response.data;
};

export const getDepartments = async () => {
  const response = await adminAxios.get(`${API_BASE}/settings/departments`);
  return response.data;
};

export const getAllUsers = async () => {
  const response = await adminAxios.get(`${API_BASE}/staff-directory/all-users`);
  if (Array.isArray(response.data)) {
    return response.data.map((u) => ({
      ...u,
      profilePic: u.profilePic ? u.profilePic.replace(/^http:\/\/(localhost|127\.0\.0\.1):(8080|8081)/i, "") : u.profilePic
    }));
  }
  return response.data;
};





export const getLabs = async () => {
  const response = await adminAxios.get('/api/admin/duty-schedule/labs');
  return response;
};

export const validateDutyOverlap = async (staffId, date, time, _t) => {
  const response = await adminAxios.get('/api/admin/duty-schedule/validate-overlap', {
    params: { staffId, date, time, _t }
  });
  return response;
};

export const sendUnitWeekNotification = async (staffType, unitName, weekStart, mainCategory = "", opdType = "") => {
  const response = await adminAxios.post('/api/admin/duty-schedule/notify-unit-week', null, {
    params: {
      staffType,
      unitName,
      weekStart,
      mainCategory,
      opdType
    }
  });
  return response;
};

export const sendDoctorConsultationNotification = async (doctorName, specialization, weekStart) => {
  const response = await adminAxios.post('/api/admin/doctor-duty-fee/notify-consultation', null, {
    params: {
      doctorName,
      specialization,
      weekStart
    }
  });
  return response.data;
};

export const sendDoctorUnitNotification = async (category, unitName, weekStart) => {
  const response = await adminAxios.post('/api/admin/doctor-duty-fee/notify-unit', null, {
    params: {
      category,
      unitName,
      weekStart
    }
  });
  return response.data;
};

export const getStockMovements = async () => {
  const response = await adminAxios.get(`${API_BASE}/stock-movements`);
  return response.data;
};

export const createStockMovement = async (payload) => {
  const response = await adminAxios.post(`${API_BASE}/stock-movements`, payload);
  return response.data;
};

export const getPendingNurseSupplyRequests = async () => {
  const response = await adminAxios.get(`/api/nurse/supply-requests/pending`);
  return response.data;
};

export const approveNurseSupplyRequest = async (id, approvedQty) => {
  const response = await adminAxios.put(`/api/nurse/supply-requests/${id}/approve`, null, {
    params: { approvedQty }
  });
  return response.data;
};

export const rejectNurseSupplyRequest = async (id, remarks) => {
  const response = await adminAxios.put(`/api/nurse/supply-requests/${id}/reject`, null, {
    params: { remarks }
  });
  return response.data;
};

export const createDirectTransfer = async (itemId, itemName, quantity, wardCode) => {
  const response = await adminAxios.post(`/api/nurse/supply-requests/direct-transfer`, null, {
    params: { itemId, itemName, quantity, wardCode }
  });
  return response.data;
};

// Pharmacy Supply Requests (Database backed)
export const getPharmacySupplyRequests = async () => {
  const response = await adminAxios.get(`/api/pharmacist/supply-requests`);
  return response.data;
};

export const getPendingPharmacySupplyRequests = async () => {
  const response = await adminAxios.get(`/api/pharmacist/supply-requests/pending`);
  return response.data;
};

export const createPharmacySupplyRequest = async (data) => {
  const response = await adminAxios.post(`/api/pharmacist/supply-requests`, data);
  return response.data;
};

export const getPendingPharmacySupplyRequestForMedicine = async (medicineId) => {
  const response = await adminAxios.get(`/api/pharmacist/supply-requests/medicine/${medicineId}/pending`);
  return response.data;
};

export const approvePharmacySupplyRequest = async (id, quantity, processedBy) => {
  const response = await adminAxios.put(`/api/pharmacist/supply-requests/${id}/approve`, { quantity, processedBy });
  return response.data;
};

export const rejectPharmacySupplyRequest = async (id, reason, processedBy) => {
  const response = await adminAxios.put(`/api/pharmacist/supply-requests/${id}/reject`, { reason, processedBy });
  return response.data;
};

// Admin Dashboard Summary & Alerts
export const getAdminDashboardSummary = () => adminAxios.get(`${API_BASE}/dashboard/summary`);
export const getAdminDashboardAlerts = () => adminAxios.get(`${API_BASE}/dashboard/alerts`);
export const acknowledgeLabAlert = (id) => adminAxios.post(`${API_BASE}/dashboard/alerts/lab/${id}/acknowledge`);
export const getAdminSettings = () => adminAxios.get(`${API_BASE}/settings`);
export const markNotificationRead = (id) => adminAxios.put(`${API_BASE}/notifications/${id}/read`);
export const getOTDashboardStats = () => adminAxios.get(`${API_BASE}/surgeries/dashboard`);
export const getAppointmentDashboardSummary = () => adminAxios.get('/api/appointment-management/dashboard');
export const getLabDashboardSummary = () => adminAxios.get('/api/lab/dashboard');
export const getNursingCoverageSummary = () => adminAxios.get('/api/nurse/head-nurse/dashboard/coverage-summary');
export const getRecentActivity = (limit = 8) => adminAxios.get(`${API_BASE}/dashboard/recent-activity?limit=${limit}`);
export const getStaffAvailability = () => adminAxios.get(`${API_BASE}/dashboard/staff-availability`);
export const getAdmissionsTrend = (days = 30) => adminAxios.get(`${API_BASE}/dashboard/admissions-trend?days=${days}`);
export const getRevenueByMethod = () => adminAxios.get(`${API_BASE}/dashboard/revenue-by-method`);
export const getBloodStockByGroup = () => adminAxios.get(`${API_BASE}/dashboard/blood-stock-by-group`);

// Admin Security endpoints
export const getLockedAccounts = () => adminAxios.get(`${API_BASE}/security/locked-accounts`);
export const unlockAccount = (id) => adminAxios.post(`${API_BASE}/security/locked-accounts/${id}/unlock`);

export const getUserTrustedDevices = (userId) => adminAxios.get(`${API_BASE}/users/${userId}/trusted-devices`);
export const revokeUserTrustedDevice = (userId, deviceId) => adminAxios.delete(`${API_BASE}/users/${userId}/trusted-devices/${deviceId}`);
