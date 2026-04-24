import axios from "axios";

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

export const getLabProfile = async () => {
    const response = await axios.get(`${API_BASE}/profile`, { headers: getAuthHeaders() });
    return response.data;
};

export const updateLabProfile = async (profileData) => {
    const response = await axios.put(`${API_BASE}/profile`, profileData, { headers: getAuthHeaders() });
    return response.data;
};

export const getLabRequests = async (status = null) => {
    const response = await axios.get(`${API_BASE}/requests`, { 
        params: { status },
        headers: getAuthHeaders() 
    });
    return response.data;
};

export const getLabDashboardStats = async () => {
    const response = await axios.get(`${API_BASE}/dashboard`, { headers: getAuthHeaders() });
    return response.data;
};

export const getMyActiveTests = async () => {
    const response = await axios.get(`${API_BASE}/my-active-tests`, { headers: getAuthHeaders() });
    return response.data;
};

export const takeTest = async (id) => {
    const response = await axios.post(`${API_BASE}/requests/${id}/take`, null, { headers: getAuthHeaders() });
    return response.data;
};

export const collectSample = async (id) => {
    const response = await axios.post(`${API_BASE}/requests/${id}/collect-sample`, null, { 
        headers: getAuthHeaders() 
    });
    return response.data;
};

export const sendToMachine = async (id) => {
    const response = await axios.post(`${API_BASE}/requests/${id}/send-to-machine`, null, { 
        headers: getAuthHeaders() 
    });
    return response.data;
};

/**
 * Submit lab results.
 * @param {number} id - Item ID
 * @param {object} resultData - { valueNumber, unit, valueText }
 * @param {File} file - Optional file blob
 */
export const submitLabResult = async (id, resultData, file = null) => {
    const formData = new FormData();
    
    if (resultData) {
        formData.append('result', new Blob([JSON.stringify(resultData)], { type: 'application/json' }));
    }
    
    if (file) {
        formData.append('file', file);
    }

    const response = await axios.post(`${API_BASE}/requests/${id}/submit-result`, formData, { 
        headers: {
            ...getAuthHeaders(),
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};

export const getTestDetails = async (id) => {
    const response = await axios.get(`${API_BASE}/requests/${id}`, { headers: getAuthHeaders() });
    return response.data;
};

export const getLabReport = async (requestId) => {
    const response = await axios.get(`${API_BASE}/reports/${requestId}`, { headers: getAuthHeaders() });
    return response.data;
};

export const getAvailability = async () => {
    const response = await axios.get(`${API_BASE}/availability`, { headers: getAuthHeaders() });
    return response.data;
};

export const toggleAvailability = async (id) => {
    const response = await axios.patch(`${API_BASE}/availability/${id}/toggle`, null, { headers: getAuthHeaders() });
    return response.data;
};

export const getResultTemplate = async (itemId) => {
    const response = await axios.get(`${API_BASE}/requests/${itemId}/result-template`, { headers: getAuthHeaders() });
    return response.data;
};

export const getReportByItem = async (itemId) => {
    const response = await axios.get(`${API_BASE}/reports/item/${itemId}`, { headers: getAuthHeaders() });
    return response.data;
};
