import axios from "axios";

const labAxios = axios.create();

// ─── Local response interceptor ────────────────────────────────────────────
labAxios.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        if (status === 401) {
            // Session expired — clear storage and redirect to login
            localStorage.removeItem('hms_session');
            sessionStorage.removeItem('hms_session');
            window.location.href = '/login';
        } else if (status === 403) {
            console.warn('Access denied (403):', error.config?.url);
        } else if (status >= 500) {
            console.error('Server error:', error.response?.data?.message || error.message);
        }
        return Promise.reject(error);
    }
);

const API_BASE = "/api/lab";

const getAuthHeaders = () => {
    try {
        const sessionString = localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session');
        const session = JSON.parse(sessionString);
        if (session?.token) {
            return { Authorization: `Bearer ${session.token}` };
        }
    } catch (e) {
        console.error("Auth header error:", e);
    }
    return {};
};

// Fetch lab technician profile
export const getLabProfile = async () => {
    const response = await labAxios.get(`${API_BASE}/profile`, { headers: getAuthHeaders() });
    return response.data;
};

// Update lab technician profile
export const updateLabProfile = async (profileData) => {
    const response = await labAxios.put(`${API_BASE}/profile`, profileData, { headers: getAuthHeaders() });
    return response.data;
};

// Fetch lab test requests
export const getLabRequests = async (status = null) => {
    const response = await labAxios.get(`${API_BASE}/requests`, {
        params: { status },
        headers: getAuthHeaders()
    });
    return response.data;
};

// Fetch dashboard statistics
export const getLabDashboardStats = async () => {
    const response = await labAxios.get(`${API_BASE}/dashboard`, { headers: getAuthHeaders() });
    return response.data;
};

// Fetch active tests assigned to current technician
export const getMyActiveTests = async () => {
    const response = await labAxios.get(`${API_BASE}/my-active-tests`, { headers: getAuthHeaders() });
    return response.data;
};

// Take ownership of a test request
export const takeTest = async (id) => {
    const response = await labAxios.post(`${API_BASE}/requests/${id}/take`, null, { headers: getAuthHeaders() });
    return response.data;
};

// Mark test sample as collected
export const collectSample = async (id) => {
    const response = await labAxios.post(`${API_BASE}/requests/${id}/collect-sample`, null, {
        headers: getAuthHeaders()
    });
    return response.data;
};

// Mark test as processing or sent to machine
export const sendToMachine = async (id) => {
    const response = await labAxios.post(`${API_BASE}/requests/${id}/send-to-machine`, null, {
        headers: getAuthHeaders()
    });
    return response.data;
};

// Submit lab test result data
export const submitLabResult = async (id, resultData, file = null) => {
    const formData = new FormData();

    if (resultData) {
        formData.append('result', new Blob([JSON.stringify(resultData)], { type: 'application/json' }));
    }

    if (file) {
        formData.append('file', file);
    }

    const response = await labAxios.post(`${API_BASE}/requests/${id}/submit-result`, formData, {
        headers: {
            ...getAuthHeaders(),
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

// Fetch details for a specific test
export const getTestDetails = async (id) => {
    const response = await labAxios.get(`${API_BASE}/requests/${id}`, { headers: getAuthHeaders() });
    return response.data;
};

// Fetch full lab report by request ID
export const getLabReport = async (requestId) => {
    const response = await labAxios.get(`${API_BASE}/reports/${requestId}`, { headers: getAuthHeaders() });
    return response.data;
};

// Fetch lab availability schedule
export const getAvailability = async () => {
    const response = await labAxios.get(`${API_BASE}/availability`, { headers: getAuthHeaders() });
    return response.data;
};

// Toggle technician availability status
export const toggleAvailability = async (id) => {
    const response = await labAxios.patch(`${API_BASE}/availability/${id}/toggle`, null, { headers: getAuthHeaders() });
    return response.data;
};

// Get expected result template format
export const getResultTemplate = async (itemId) => {
    const response = await labAxios.get(`${API_BASE}/requests/${itemId}/result-template`, { headers: getAuthHeaders() });
    return response.data;
};

// Get individual item report
export const getReportByItem = async (itemId) => {
    const response = await labAxios.get(`${API_BASE}/reports/item/${itemId}`, { headers: getAuthHeaders() });
    return response.data;
};

// Fetch and manage lab inventory items
export const getInventoryItems = () =>
    labAxios.get(`${API_BASE}/inventory/items`,
        { headers: getAuthHeaders() });

export const getInventoryItem = (itemId) =>
    labAxios.get(`${API_BASE}/inventory/items/${itemId}`,
        { headers: getAuthHeaders() });

export const addInventoryItem = (data) =>
    labAxios.post(`${API_BASE}/inventory/items`, data,
        { headers: getAuthHeaders() });

export const addStock = (itemId, data) =>
    labAxios.post(
        `${API_BASE}/inventory/items/${itemId}/add-stock`,
        data, { headers: getAuthHeaders() });

export const logWastage = (itemId, data) =>
    labAxios.post(
        `${API_BASE}/inventory/items/${itemId}/wastage`,
        data, { headers: getAuthHeaders() });

export const adjustStock = (itemId, data) =>
    labAxios.post(
        `${API_BASE}/inventory/items/${itemId}/adjust`,
        data, { headers: getAuthHeaders() });

export const updateInventoryItem = (itemId, data) =>
    labAxios.patch(
        `${API_BASE}/inventory/items/${itemId}`, data,
        { headers: getAuthHeaders() });

// Inventory stock alerts management
export const getInventoryAlerts = () =>
    labAxios.get(`${API_BASE}/inventory/alerts`,
        { headers: getAuthHeaders() });

export const acknowledgeAlert = (alertId) =>
    labAxios.post(
        `${API_BASE}/inventory/alerts/${alertId}/acknowledge`,
        {}, { headers: getAuthHeaders() });

// Reagent configuration endpoints
export const getReagentConfigs = () =>
    labAxios.get(`${API_BASE}/inventory/reagent-configs`,
        { headers: getAuthHeaders() });

export const addReagentConfig = (data) =>
    labAxios.post(`${API_BASE}/inventory/reagent-configs`,
        data, { headers: getAuthHeaders() });

export const updateReagentConfig = (configId, data) =>
    labAxios.put(
        `${API_BASE}/inventory/reagent-configs/${configId}`,
        data, { headers: getAuthHeaders() });

export const deleteReagentConfig = (configId) =>
    labAxios.delete(`${API_BASE}/inventory/reagent-configs/${configId}`,
        { headers: getAuthHeaders() });

// Generate and fetch lab reports
export const getConsumptionReport = (from, to) =>
    labAxios.get(`${API_BASE}/inventory/reports/consumption`,
        {
            params: { fromDate: from, toDate: to },
            headers: getAuthHeaders()
        });

export const getLowStockReport = () =>
    labAxios.get(`${API_BASE}/inventory/reports/low-stock`,
        { headers: getAuthHeaders() });

export const getExpiryReport = () =>
    labAxios.get(`${API_BASE}/inventory/reports/expiry`,
        { headers: getAuthHeaders() });

export const getItemHistory = (itemId) =>
    labAxios.get(
        `${API_BASE}/inventory/items/${itemId}/history`,
        { headers: getAuthHeaders() });
export const generateInventoryPdf = async (data) => {
    const response = await labAxios.post(`${API_BASE}/inventory/generate-pdf`, data, {
        headers: getAuthHeaders()
    });
    return response.data;
};

export const getMyReports = (params) =>
    labAxios.get(`${API_BASE}/my-reports`, {
        params,
        headers: getAuthHeaders()
    });

// Download generated file blob
export const downloadFile = async (url) => {
    const response = await labAxios.get(url, {
        headers: getAuthHeaders(),
        responseType: 'blob'
    });
    return response.data;
};

// Notification Endpoints
export const getMyNotifications = async () => {
    const response = await labAxios.get(`${API_BASE}/notifications`, {
        headers: getAuthHeaders()
    });
    return response.data;
};

export const markNotificationRead = async (id) => {
    const response = await labAxios.post(`${API_BASE}/notifications/${id}/read`, null, {
        headers: getAuthHeaders()
    });
    return response.data;
};

// Fetch previous test results for a patient + test code
export const getTestHistory = async (patientCode, testCode) => {
    const response = await labAxios.get(`${API_BASE}/patient/${patientCode}/test-history`, {
        params: { testCode },
        headers: getAuthHeaders()
    });
    return response.data;
};

// Save current form entries as a draft (no PDF generated)
export const saveLabDraft = async (id, resultData, file = null) => {
    const formData = new FormData();
    formData.append('result', new Blob([JSON.stringify(resultData)], { type: 'application/json' }));
    if (file) formData.append('file', file);
    const response = await labAxios.post(`${API_BASE}/requests/${id}/save-draft`, formData, {
        headers: { ...getAuthHeaders(), 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
};

// Get existing draft for a test item
export const getLabDraft = async (id) => {
    try {
        const response = await labAxios.get(`${API_BASE}/requests/${id}/draft`, { headers: getAuthHeaders() });
        return response.data;
    } catch (e) {
        if (e.response?.status === 204) return null;
        throw e;
    }
};

export const getResultForValidation = async (itemId) => {
    const response = await labAxios.get(`${API_BASE}/requests/${itemId}/result`, { headers: getAuthHeaders() });
    return response.data;
};

// Get all tests pending peer validation (excludes own submissions)
export const getPendingValidation = async () => {
    const response = await labAxios.get(`${API_BASE}/pending-validation`, { headers: getAuthHeaders() });
    return response.data;
};

// Validate and release a lab result (generates PDF + sends email)
export const validateAndRelease = async (id, notes = '') => {
    const params = notes ? { notes } : {};
    const response = await labAxios.post(`${API_BASE}/requests/${id}/validate-release`, null, {
        params,
        headers: getAuthHeaders()
    });
    return response.data;
};

// Return a result to DRAFT for correction
export const returnForCorrection = async (id, notes) => {
    const response = await labAxios.post(`${API_BASE}/requests/${id}/return-correction${notes ? `?notes=${encodeURIComponent(notes)}` : ''}`, null, {
        headers: getAuthHeaders()
    });
    return response.data;
};

// Upload technician's signature image (expects a File/Blob)
export const uploadSignature = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await labAxios.post(`${API_BASE}/profile/signature`, formData, {
        headers: { ...getAuthHeaders(), 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
};

// Get current technician's signature URL/path
export const getMySignature = async () => {
    const response = await labAxios.get(`${API_BASE}/profile/signature`, { headers: getAuthHeaders() });
    return response.data;
};

// ─── Messaging ───────────────────────────────────────────────────────────────

export const getInbox = async () => {
    const res = await labAxios.get(`${API_BASE}/messages/inbox`, { headers: getAuthHeaders() });
    return res.data;
};

export const getSentMessages = async () => {
    const res = await labAxios.get(`${API_BASE}/messages/sent`, { headers: getAuthHeaders() });
    return res.data;
};

export const getUnreadMessageCount = async () => {
    try {
        const response = await labAxios.get(`${API_BASE}/messages/unread-count`, { headers: getAuthHeaders() });
        return response.data;
    } catch (e) {
        return { count: 0 };
    }
};

export const getMessageById = async (id) => {
    const res = await labAxios.get(`${API_BASE}/messages/${id}`, { headers: getAuthHeaders() });
    return res.data;
};

export const getMessageThread = async (parentId) => {
    const res = await labAxios.get(`${API_BASE}/messages/thread/${parentId}`, { headers: getAuthHeaders() });
    return res.data;
};

export const sendMessage = async (payload) => {
    const res = await labAxios.post(`${API_BASE}/messages/send`, payload, { headers: getAuthHeaders() });
    return res.data;
};

export const deleteMessage = async (id) => {
    await labAxios.delete(`${API_BASE}/messages/${id}`, { headers: getAuthHeaders() });
};

export const getColleagues = async () => {
    const res = await labAxios.get(`${API_BASE}/messages/colleagues`, { headers: getAuthHeaders() });
    return res.data;
};
