import axios from 'axios';

const API_URL = "/api/admin/audit-logs";

const getHeaders = () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return { Authorization: `Bearer ${session?.token}` };
};

export const getAuditLogs = async (params) => {
    const res = await axios.get(API_URL, {
        params,
        headers: getHeaders()
    });
    return res.data;
};

export const getAuditStats = async () => {
    const res = await axios.get(`${API_URL}/stats`, {
        headers: getHeaders()
    });
    return res.data;
};

export const exportAuditLogsCSV = async (params) => {
    const res = await axios.get(`${API_URL}/export/csv`, {
        params,
        responseType: 'blob',
        headers: getHeaders()
    });
    return res.data; // Returns a Blob
};

export const downloadAuditLogsCSV = async (params) => {
    const data = await exportAuditLogsCSV(params);
    const url = window.URL.createObjectURL(new Blob([data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `system_audit_logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};
