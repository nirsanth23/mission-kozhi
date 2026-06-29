import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const API_PATH = '/api/doctor/blood-requests';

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

const requestDoctorApi = async (requestFn) => {
  let lastError;
  const headers = getAuthHeader();
  
  for (const baseUrl of API_BASE_CANDIDATES) {
    try {
      return await requestFn(baseUrl, headers);
    } catch (error) {
      lastError = error;
      if (!isRetryableApiError(error)) {
        throw error;
      }
    }
  }
  throw lastError || new Error('Unable to connect to doctor blood bank API');
};

const getAvatarStyle = (name) => {
  const hash = [...name].reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const styles = [
    'bg-[#EFF6FF] text-[#061E8A]',
    'bg-gray-100 text-gray-700',
    'bg-[#FFFDF5] text-amber-800',
    'bg-[#F0FDF4] text-green-800'
  ];
  return styles[hash % styles.length];
};

const mapTransfusionRequest = (req) => {
  const name = req.patientName || 'N/A';
  const initials = name.split(' ').map(w => w[0]).filter(Boolean).join('').toUpperCase().substring(0, 2) || 'PT';
  const urgency = req.urgency || (req.units >= 3 ? 'Emergency' : 'Urgent');
  
  const urgencyClass = urgency === 'Emergency'
    ? 'bg-[#FFF5F5] text-[#E53E3E] border-[#FED7D7]'
    : urgency === 'Urgent'
      ? 'bg-[#FFFAF0] text-[#DD6B20] border-[#FEEBC8]'
      : 'bg-[#EFF6FF] text-[#3182CE] border-[#BEE3F8]';

  const status = req.status || 'Pending';
  const statusDot = status === 'Approved' ? 'bg-emerald-500' : status === 'Rejected' ? 'bg-red-500' : 'bg-amber-500';
  const statusClass = status === 'Approved' ? 'text-emerald-600 font-extrabold' : status === 'Rejected' ? 'text-red-600 font-extrabold' : 'text-amber-600 font-extrabold';

  return {
    id: req.requestId || `#TRX-${req.id}`,
    dbId: req.id,
    patientId: req.patientId || 'N/A',
    patientName: name,
    initials: initials,
    avatarBg: getAvatarStyle(name),
    group: req.bloodGroup,
    units: req.units,
    urgency: urgency,
    urgencyClass: urgencyClass,
    status: status,
    statusDot: statusDot,
    statusClass: statusClass
  };
};

export const getPendingTransfusionRequests = async () => {
  const response = await requestDoctorApi((base, headers) => axios.get(buildUrl(base, API_PATH), {
    headers: { ...headers },
    timeout: 5000
  }));
  return Array.isArray(response.data) ? response.data.map(mapTransfusionRequest) : [];
};

export const createTransfusionRequest = async (payload) => {
  const headers = getAuthHeader();
  const url = buildUrl(API_BASE_CANDIDATES[0] || '', API_PATH);
  const response = await axios.post(url, payload, {
    headers: { ...headers },
    timeout: 8000
  });
  return mapTransfusionRequest(response.data);
};

export const getBloodInventory = async () => {
  const response = await requestDoctorApi((base, headers) => axios.get(buildUrl(base, '/api/admin/blood-units'), {
    headers: { ...headers },
    timeout: 5000
  }));
  
  const inventory = {
    'A+': 0, 'O+': 0, 'B+': 0, 'AB+': 0,
    'A-': 0, 'O-': 0, 'B-': 0, 'AB-': 0
  };
  
  if (Array.isArray(response.data)) {
    response.data.forEach(unit => {
      const group = unit.bloodGroup;
      const status = unit.status;
      const qty = Number(unit.quantity) || 1;

      // Only sum units that are actively available in inventory
      if (group && status !== 'Discarded' && status !== 'Issued' && status !== 'Transferred' && qty > 0) {
        if (inventory[group] !== undefined) {
          inventory[group] += qty;
        } else {
          inventory[group] = qty;
        }
      }
    });
  }
  
  return inventory;
};
