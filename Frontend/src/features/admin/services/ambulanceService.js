import axios from "axios";

const API_BASE = "/api/admin/ambulance";

// Vehicles
export const getVehicles = (status = "") => axios.get(`${API_BASE}/vehicles${status ? `?status=${status}` : ""}`);
export const getVehicleById = (id) => axios.get(`${API_BASE}/vehicles/${id}`);
export const createVehicle = (data) => axios.post(`${API_BASE}/vehicles`, data);
export const updateVehicle = (id, data) => axios.put(`${API_BASE}/vehicles/${id}`, data);
export const deleteVehicle = (id) => axios.delete(`${API_BASE}/vehicles/${id}`);
export const getAvailableVehicles = (date, startTime, endTime) =>
  axios.get(`${API_BASE}/vehicles/available?date=${date}&startTime=${startTime}&endTime=${endTime}`);

// Drivers
export const getDrivers = (status = "") => axios.get(`${API_BASE}/drivers${status ? `?status=${status}` : ""}`);
export const getDriverById = (id) => axios.get(`${API_BASE}/drivers/${id}`);
export const createDriver = (data) => axios.post(`${API_BASE}/drivers`, data);
export const updateDriver = (id, data) => axios.put(`${API_BASE}/drivers/${id}`, data);
export const deleteDriver = (id) => axios.delete(`${API_BASE}/drivers/${id}`);
export const getAvailableDrivers = (date, startTime, endTime) =>
  axios.get(`${API_BASE}/drivers/available?date=${date}&startTime=${startTime}&endTime=${endTime}`);

// Shifts
export const getDriverShifts = (driverId) => axios.get(`${API_BASE}/drivers/${driverId}/shifts`);
export const createDriverShift = (driverId, data) => axios.post(`${API_BASE}/drivers/${driverId}/shifts`, data);
export const updateDriverShift = (driverId, shiftId, data) => axios.put(`${API_BASE}/drivers/${driverId}/shifts/${shiftId}`, data);
export const deleteDriverShift = (driverId, shiftId) => axios.delete(`${API_BASE}/drivers/${driverId}/shifts/${shiftId}`);
export const getShiftsForDate = (date) => axios.get(`${API_BASE}/shifts?date=${date}`);

// Bookings
export const getBookings = (status = "", date = "") => {
  let url = `${API_BASE}/bookings?`;
  if (status) url += `status=${status}&`;
  if (date) url += `date=${date}&`;
  return axios.get(url);
};
export const getBookingById = (id) => axios.get(`${API_BASE}/bookings/${id}`);
export const createBooking = (data) => axios.post(`${API_BASE}/bookings`, data);
export const assignBooking = (id, vehicleId, driverId) => axios.put(`${API_BASE}/bookings/${id}/assign`, { vehicleId, driverId });
export const updateBookingStatus = (id, status) => axios.put(`${API_BASE}/bookings/${id}/status`, { status });
export const cancelBooking = (id, cancellationReason) => axios.put(`${API_BASE}/bookings/${id}/cancel`, { cancellationReason });
export const deleteBooking = (id) => axios.delete(`${API_BASE}/bookings/${id}`);

// File Upload Utility
export const uploadFile = async (file, type) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("type", type);
  const response = await axios.post("/api/admin/uploads", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};
