import axios from "axios";

const API_BASE = "/api/admin/ambulance";

const ambulanceAxios = axios.create();

// Add interceptor to include Authorization header
ambulanceAxios.interceptors.request.use(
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
ambulanceAxios.interceptors.response.use(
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

// Vehicles
export const getVehicles = (status = "") => ambulanceAxios.get(`${API_BASE}/vehicles${status ? `?status=${status}` : ""}`);
export const getVehicleById = (id) => ambulanceAxios.get(`${API_BASE}/vehicles/${id}`);
export const createVehicle = (data) => ambulanceAxios.post(`${API_BASE}/vehicles`, data);
export const updateVehicle = (id, data) => ambulanceAxios.put(`${API_BASE}/vehicles/${id}`, data);
export const deleteVehicle = (id) => ambulanceAxios.delete(`${API_BASE}/vehicles/${id}`);
export const getAvailableVehicles = (date, startTime, endTime) =>
  ambulanceAxios.get(`${API_BASE}/vehicles/available?date=${date}&startTime=${startTime}&endTime=${endTime}`);

// Drivers
export const getDrivers = (status = "") => ambulanceAxios.get(`${API_BASE}/drivers${status ? `?status=${status}` : ""}`);
export const getDriverById = (id) => ambulanceAxios.get(`${API_BASE}/drivers/${id}`);
export const createDriver = (data) => ambulanceAxios.post(`${API_BASE}/drivers`, data);
export const updateDriver = (id, data) => ambulanceAxios.put(`${API_BASE}/drivers/${id}`, data);
export const deleteDriver = (id) => ambulanceAxios.delete(`${API_BASE}/drivers/${id}`);
export const getAvailableDrivers = (date, startTime, endTime) =>
  ambulanceAxios.get(`${API_BASE}/drivers/available?date=${date}&startTime=${startTime}&endTime=${endTime}`);

// Shifts
export const getDriverShifts = (driverId) => ambulanceAxios.get(`${API_BASE}/drivers/${driverId}/shifts`);
export const createDriverShift = (driverId, data) => ambulanceAxios.post(`${API_BASE}/drivers/${driverId}/shifts`, data);
export const updateDriverShift = (driverId, shiftId, data) => ambulanceAxios.put(`${API_BASE}/drivers/${driverId}/shifts/${shiftId}`, data);
export const deleteDriverShift = (driverId, shiftId) => ambulanceAxios.delete(`${API_BASE}/drivers/${driverId}/shifts/${shiftId}`);
export const getShiftsForDate = (date) => ambulanceAxios.get(`${API_BASE}/shifts?date=${date}`);

// Bookings
export const getBookings = (status = "", date = "") => {
  let url = `${API_BASE}/bookings?`;
  if (status) url += `status=${status}&`;
  if (date) url += `date=${date}&`;
  return ambulanceAxios.get(url);
};
export const getBookingById = (id) => ambulanceAxios.get(`${API_BASE}/bookings/${id}`);
export const createBooking = (data) => ambulanceAxios.post(`${API_BASE}/bookings`, data);
export const assignBooking = (id, vehicleId, driverId) => ambulanceAxios.put(`${API_BASE}/bookings/${id}/assign`, { vehicleId, driverId });
export const updateBookingStatus = (id, status) => ambulanceAxios.put(`${API_BASE}/bookings/${id}/status`, { status });
export const cancelBooking = (id, cancellationReason) => ambulanceAxios.put(`${API_BASE}/bookings/${id}/cancel`, { cancellationReason });
export const deleteBooking = (id) => ambulanceAxios.delete(`${API_BASE}/bookings/${id}`);

// File Upload Utility
export const uploadFile = async (file, type) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("type", type);
  const response = await ambulanceAxios.post("/api/admin/uploads", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};
