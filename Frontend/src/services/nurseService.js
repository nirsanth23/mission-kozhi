import axios from 'axios';

const API_BASE = '/api/nurse';

// Create a dedicated axios instance for Nurse Portal
const nurseService = axios.create({
  baseURL: API_BASE,
});

// Request Interceptor: Attach Token
nurseService.interceptors.request.use(
  (config) => {
    try {
      const sessionString = localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session');
      if (sessionString) {
        const session = JSON.parse(sessionString);
        if (session && session.token) {
          config.headers.Authorization = `Bearer ${session.token}`;
        }
      }
    } catch (error) {
      // Ignore parsing errors, just don't attach token
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle 401 Unauthorized
nurseService.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear invalid session on 401
      localStorage.removeItem('hms_session');
      sessionStorage.removeItem('hms_session');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/* =========================================
   NURSE API EXPORTS
========================================= */

// Context & Assignment (Phase 2 endpoints)
export const getNurseContext = () => nurseService.get(`/context/me`);
export const getWardContextPatients = () => nurseService.get(`/context/ward/patients`);
export const getWardContextRooms = () => nurseService.get(`/context/ward/rooms`);
export const getWardContextVitals = () => nurseService.get(`/context/ward/vitals`);
export const getWardContextNotes = () => nurseService.get(`/context/ward/notes`);
export const getHeadNurseWards = () => nurseService.get(`/head-nurse/wards`);
export const getHeadNurseWardNurses = (wardId) => nurseService.get(`/head-nurse/ward/${wardId}/nurses`);

// Dashboard / Ward Overview
export const getNurseDashboardStats = (nurseId) => nurseService.get(`/dashboard/stats/${nurseId}`);
export const getNurseTasks = (nurseId) => nurseService.get(`/tasks?nurseId=${nurseId}`);
export const createNurseTask = (payload) => nurseService.post(`/tasks`, payload);
export const toggleNurseTask = (taskId) => nurseService.put(`/tasks/${taskId}/toggle`, {});
export const deleteNurseTask = (taskId) => nurseService.delete(`/tasks/${taskId}`);

// Beds / Ward
export const getNurseBeds = () => nurseService.get(`/beds`);
export const updateBedStatus = (bedId, payload) => nurseService.put(`/beds/${bedId}/status`, payload);

// Patients
export const getNursePatients = (nurseId) => {
  const qs = nurseId ? `?nurseId=${nurseId}` : '';
  return nurseService.get(`/patients${qs}`);
};
export const getOutpatientsList = () => nurseService.get(`/outpatients-list`);
export const markOutpatientChecked = (appointmentId) => nurseService.put(`/outpatients/checked/${appointmentId}`);

// Vitals
export const getPatientVitals = (patientId, nurseId) => {
    const qs = nurseId ? `?nurseId=${nurseId}` : '';
    return nurseService.get(`/vitals/patient/${patientId}${qs}`);
};
export const addPatientVitals = (payload) => nurseService.post(`/vitals`, payload);
export const updatePatientVitalsStatus = (patientId, payload) => nurseService.patch(`/vitals/patient/${patientId}/status`, payload);

// Admissions
export const saveAdmissionDraft = (payload) => nurseService.post(`/admissions/save-draft`, payload);
export const completeAdmission = (payload) => nurseService.post(`/admissions/complete`, payload);

// Schedule
export const getNurseScheduleToday = (nurseId) => nurseService.get(`/schedule/today?nurseId=${nurseId}`);
export const getNurseSchedulePast = (nurseId) => nurseService.get(`/schedule/past?nurseId=${nurseId}`);
export const getNurseScheduleFuture = (nurseId) => nurseService.get(`/schedule/future?nurseId=${nurseId}`);

export const getNurseSchedule = async (nurseId) => {
  const [todayRes, pastRes, futureRes] = await Promise.all([
    getNurseScheduleToday(nurseId).catch(() => ({ data: [] })),
    getNurseSchedulePast(nurseId).catch(() => ({ data: [] })),
    getNurseScheduleFuture(nurseId).catch(() => ({ data: [] }))
  ]);

  return {
    todayInpatient: Array.isArray(todayRes.data) ? todayRes.data : [],
    pastInpatient: Array.isArray(pastRes.data) ? pastRes.data : [],
    futureInpatient: Array.isArray(futureRes.data) ? futureRes.data : []
  };
};

// Daily Notes
export const getDailyNotes = () => nurseService.get(`/daily-notes`);
export const getPatientDailyNotes = (patientId) => nurseService.get(`/notes/patient/${patientId}`);


export const createDailyNote = (payload) => nurseService.post(`/daily-notes`, payload);
export const createPatientDailyNote = (payload) => nurseService.post(`/notes`, payload);

// Notifications
export const getNurseNotifications = (nurseId) => nurseService.get(`/notifications/${nurseId}`);
export const markNotificationRead = (notificationId) => nurseService.put(`/notifications/${notificationId}/read`, {});

// Patient Transfer
export const getNurseTransfers = (patientId) => nurseService.get(`/transfers/patient/${patientId}`);
export const createPatientTransfer = (payload) => nurseService.post(`/transfers`, payload);

// Discharge
export const getDischargeChecklist = (patientId) => nurseService.get(`/discharge-checklist/${patientId}`);
export const saveDischargeChecklist = (payload) => nurseService.post(`/discharge-checklist`, payload);

// Inventory / Ward Management
export const getNurseInventory = () => nurseService.get(`/inventory`);
export const returnNurseEquipment = (inventoryItemId, quantity) => nurseService.post(`/inventory/${inventoryItemId}/return-equipment`, null, {
  params: { quantity }
});
export const keepNurseEquipment = (inventoryItemId, quantity) => nurseService.post(`/inventory/${inventoryItemId}/keep-equipment`, null, {
  params: { quantity }
});
export const getSupplyRequests = () => nurseService.get(`/inventory/supply-requests`);

// Supply Request Feature (Pharmacist Integration)
export const getNurseSupplyItems = () => nurseService.get('/supply-requests/items');
export const createNurseSupplyRequest = (data) => nurseService.post('/supply-requests', data);
export const getMyNurseSupplyRequests = () => nurseService.get('/supply-requests/my');
export const cancelNurseSupplyRequest = (id) => nurseService.put(`/supply-requests/${id}/cancel`);
export const getNurseStockMovements = () => nurseService.get('/supply-requests/stock-movements');
// Physicians / Staff
export const getOnCallPhysicians = () => nurseService.get(`/physicians/on-call`);
export const getShiftAssignments = () => nurseService.get(`/shift-assignments`);
export const getPhysiciansDirectory = () => nurseService.get(`/physicians-directory`);

// Profile
export const getNurseProfile = () => nurseService.get(`/profile`);
export const updateNurseProfile = (payload) => nurseService.put(`/profile`, payload);

// OT Bookings
export const getOTBookings = () => nurseService.get(`/ot-bookings`);
export const createOTBooking = (payload) => nurseService.post(`/ot-bookings`, payload);
export const deleteOTBooking = (id) => nurseService.delete(`/ot-bookings/${id}`);

// --- Head Nurse specific endpoints ---
export const getHeadNurseDashboard = (date) => nurseService.get(`/head-nurse/dashboard${date ? `?date=${date}` : ''}`);
export const getHeadNurseStaff = () => nurseService.get(`/head-nurse/dashboard/staff`);
export const getHeadNurseOnDuty = (date) => nurseService.get(`/head-nurse/dashboard/on-duty${date ? `?date=${date}` : ''}`);
export const getHeadNurseUnassigned = (date) => nurseService.get(`/head-nurse/dashboard/unassigned${date ? `?date=${date}` : ''}`);

export const getHeadNurseMyShift = () => nurseService.get(`/head-nurse/my-shift`);
export const getWardInchargeShifts = (wardCode, date) => nurseService.get(`/head-nurse/ward-incharge/shifts?wardCode=${wardCode}&date=${date}`);
export const getWardInchargeCandidates = (wardCode, date, shiftId) => nurseService.get(`/head-nurse/ward-incharge/candidates?wardCode=${wardCode}&date=${date}&shiftId=${shiftId}`);
export const updateWardIncharge = (data) => nurseService.put(`/head-nurse/ward-incharge`, data);

export default nurseService;

// Assign Bed
export const assignPatientBed = (patientId, payload) => nurseService.put(`/patients/${patientId}/assign-bed`, payload);
export const movePatientBed = (patientId, payload) => nurseService.put(`/patients/${patientId}/move-bed`, payload);


export const getNurseDressingDashboardStats = () => nurseService.get('/dressing-requests/dashboard-stats');

export const getNurseOTDashboardStats = () => nurseService.get('/surgeries/dashboard-stats');

