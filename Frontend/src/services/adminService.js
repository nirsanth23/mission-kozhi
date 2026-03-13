import axios from "axios";

const API_BASE = "http://localhost:8080/api/admin";

// ===== REPORT API =====
export const getAllReports = () => axios.get(`${API_BASE}/reports`);
export const getReportById = (id) => axios.get(`${API_BASE}/reports/${id}`);

// ===== BED / WARD API =====
export const getAllBeds = () => axios.get(`${API_BASE}/beds`);
export const getBedById = (id) => axios.get(`${API_BASE}/beds/${id}`);
export const createBed = (data) => axios.post(`${API_BASE}/beds`, data);
export const updateBed = (id, data) => axios.put(`${API_BASE}/beds/${id}`, data);
export const deleteBed = (id) => axios.delete(`${API_BASE}/beds/${id}`);
