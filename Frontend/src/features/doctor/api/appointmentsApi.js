import axios from 'axios';

// Communicates with the backend server to fetch, create, and update appointments.

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const APPOINTMENTS_PATH = '/api/doctor/appointments';

const API_BASE_CANDIDATES = [
  API_BASE_URL,
  ''
].filter((value, index, array) => value !== undefined && value !== null && value !== '' && array.indexOf(value) === index);

if (API_BASE_CANDIDATES.length === 0) API_BASE_CANDIDATES.push('');

const buildUrl = (base, path) => `${base}${path}`;

const isRetryableApiError = (error) => {
  const status = error?.response?.status;
  if (!status) {
    return true;
  }

  return status === 404 || (status >= 500 && status <= 599);
};

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};

const requestDoctorApi = async (path) => {
  let lastError;
  const headers = getAuthHeader();

  for (const baseUrl of API_BASE_CANDIDATES) {
    try {
      return await axios.get(buildUrl(baseUrl, path), { 
        headers: { ...headers },
        timeout: 5000 
      });
    } catch (error) {
      lastError = error;
      if (!isRetryableApiError(error)) {
        throw error;
      }
    }
  }

  throw lastError || new Error('Unable to connect to doctor appointments API');
};

const mutateDoctorApi = async (method, path, payload) => {
  let lastError;
  const headers = getAuthHeader();

  for (const baseUrl of API_BASE_CANDIDATES) {
    try {
      return await axios({
        method,
        url: buildUrl(baseUrl, path),
        data: payload,
        headers: { ...headers },
        timeout: 8000
      });
    } catch (error) {
      lastError = error;
      if (!isRetryableApiError(error)) {
        throw error;
      }
    }
  }

  throw lastError || new Error('Unable to connect to doctor appointments API');
};

const formatAppointmentTime = (value) => {
  if (!value) {
    return '--:--';
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return '--:--';
  }

  return parsed.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatDisplayDate = (value) => {
  if (!value) {
    return '-';
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const mapDoctorAppointment = (appointment) => {
  if (!appointment) return null;
  
  // Build appointmentDateTime from raw date+time if the combined field is null
  let dateTime = appointment?.appointmentDateTime || null;
  if (!dateTime && appointment?.appointmentDate && appointment?.appointmentTime) {
    const timeStr = (appointment.appointmentTime || '').trim();
    let time24 = timeStr;
    // Parse "10:10 AM" or "08.00 PM" format
    if (/am|pm/i.test(timeStr)) {
      const cleaned = timeStr.replace('.', ':');
      const [timePart, amPm = 'AM'] = cleaned.split(/\s+/);
      const [hStr, mStr = '0'] = timePart.split(':');
      let h = parseInt(hStr, 10);
      const m = parseInt(mStr, 10);
      if (amPm.toUpperCase() === 'PM' && h !== 12) h += 12;
      if (amPm.toUpperCase() === 'AM' && h === 12) h = 0;
      time24 = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    } else if (timeStr.includes('.')) {
      time24 = timeStr.replace('.', ':');
    }
    dateTime = `${appointment.appointmentDate}T${time24}:00`;
  }

  return {
    id: appointment?.id || appointment?.appointmentId,
    appointmentId: appointment?.id || appointment?.appointmentId,
    patientId: appointment?.patientId,
    patientCode: appointment?.patientCode || '',
    name: appointment?.patientName || '-',
    patientName: appointment?.patientName || '-',
    patientNic: appointment?.patientNic || '-',
    patientMobileNumber: appointment?.patientMobileNumber || '-',
    patientDateOfBirth: appointment?.patientDateOfBirth || null,
    patientDateOfBirthLabel: formatDisplayDate(appointment?.patientDateOfBirth),
    patientAdmittedOn: appointment?.patientAdmittedOn || null,
    patientAdmittedOnLabel: formatDisplayDate(appointment?.patientAdmittedOn),
    doctorCode: appointment?.doctorCode || '',
    doctorName: appointment?.doctorName || '',
    appointmentDateTime: dateTime,
    appointmentDate: appointment?.appointmentDate || null,
    appointmentTime: appointment?.appointmentTime || null,
    status: appointment?.status || 'Scheduled',
    statusLabel: appointment?.status || 'Scheduled',
    time: formatAppointmentTime(dateTime),
    type: appointment?.status || 'Scheduled',
    notes: appointment?.notes || '',
    diagnosis: appointment?.diagnosis || '',
    department: appointment?.department || '',
    consultationType: appointment?.consultationType || 'Consultation',
    priority: appointment?.priority || 'Routine'
  };
};

const normalizeAppointmentStatus = (value) => String(value || '').trim().toLowerCase();

const isCompletedOrCancelled = (appointment) => {
  const normalizedStatus = normalizeAppointmentStatus(appointment?.status || appointment?.type);
  return normalizedStatus === 'completed' || normalizedStatus === 'cancelled' || normalizedStatus === 'canceled';
};

export const getTodaysAppointments = (appointments, referenceDate = new Date()) => {
  const refDateStr = [
    referenceDate.getFullYear(),
    String(referenceDate.getMonth() + 1).padStart(2, '0'),
    String(referenceDate.getDate()).padStart(2, '0'),
  ].join('-');

  return (Array.isArray(appointments) ? appointments : []).filter((appointment) => {
    // Primary: match via appointmentDate string (most reliable)
    if (appointment?.appointmentDate) {
      return appointment.appointmentDate === refDateStr;
    }
    // Fallback: match via appointmentDateTime Date object
    const dateTime = new Date(appointment?.appointmentDateTime);
    if (Number.isNaN(dateTime.getTime())) {
      return false;
    }
    return (
      dateTime.getFullYear() === referenceDate.getFullYear() &&
      dateTime.getMonth() === referenceDate.getMonth() &&
      dateTime.getDate() === referenceDate.getDate()
    );
  });
};

export const getAppointmentsForDate = (appointments, referenceDate = new Date()) => {
  return getTodaysAppointments(appointments, referenceDate);
};

export const getTodaysRemainingAppointments = (appointments, referenceDate = new Date()) => {
  return getAppointmentsForDate(appointments, referenceDate).filter((appointment) => !isCompletedOrCancelled(appointment));
};

export const updateOpdAppointmentStatus = async (id, status) => {
  return await mutateDoctorApi('PATCH', `/api/receptionist/opd-appointments/${id}/status`, { status });
};

export const getDoctorAppointments = async (doctorCode) => {
  const path = doctorCode ? `${APPOINTMENTS_PATH}?doctorCode=${encodeURIComponent(doctorCode)}` : APPOINTMENTS_PATH;
  const response = await requestDoctorApi(path);
  return Array.isArray(response.data) ? response.data.map(mapDoctorAppointment) : [];
};

export const updateDoctorAppointment = async (appointmentId, payload) => {
  console.log("Updating appointment:", appointmentId, payload);
  try {
    if (payload.status && appointmentId) {
      const headers = getAuthHeader();
      const res = await fetch(`/api/appointments/${appointmentId}/status`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ status: payload.status })
      });
      if (!res.ok) {
        console.error("Failed to patch status via fetch:", res.status);
      } else {
        console.log("Successfully patched status via fetch");
      }
    }
  } catch (e) {
    console.error('Failed to patch generic status:', e);
  }

  const response = await mutateDoctorApi('put', `${APPOINTMENTS_PATH}/${appointmentId}`, payload);
  return mapDoctorAppointment(response.data || {});
};

