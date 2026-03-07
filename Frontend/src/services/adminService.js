import axios from "axios";

const API_BASE = "http://localhost:8080/api/admin";

// ===== NURSE API =====
export const getAllNurses = () => axios.get(`${API_BASE}/nurses`);
export const getNurseById = (id) => axios.get(`${API_BASE}/nurses/${id}`);
export const createNurse = (data) => axios.post(`${API_BASE}/nurses`, data);
export const updateNurse = (id, data) => axios.put(`${API_BASE}/nurses/${id}`, data);
export const deleteNurse = (id) => axios.delete(`${API_BASE}/nurses/${id}`);

// ===== REPORT API =====
export const getAllReports = () => axios.get(`${API_BASE}/reports`);
export const getReportById = (id) => axios.get(`${API_BASE}/reports/${id}`);
