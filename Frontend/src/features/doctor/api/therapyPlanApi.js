import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
const API_PATH = '/api/doctor/therapy-plans';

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
  throw lastError || new Error('Unable to connect to doctor therapy plan API');
};

const generateSparkHeights = (id) => {
  const presets = [
    [20, 40, 60, 80, 100],
    [30, 50, 70, 90, 100],
    [15, 30, 45, 65, 80],
    [20, 40, 50, 70, 90],
    [10, 25, 40, 60, 75],
    [20, 50, 75, 100, 100]
  ];
  return presets[id % presets.length];
};

const mapTherapyPlan = (plan) => {
  const status = plan.status || 'Active';
  const name = plan.patientName || 'N/A';
  const initials = name.split(' ').map(n => n[0]).filter(Boolean).join('').toUpperCase().slice(0, 2) || 'PT';

  const statusClass = status === 'Completed' 
    ? 'bg-[#DCFCE7] text-[#22C55E] border-[#BBF7D0]' 
    : status === 'Pending' 
      ? 'bg-[#FEE2E2] text-[#EF4444] border-[#FCA5A5]/30' 
      : 'bg-[#EAF6FF] text-[#061E8A] border-[#D9EAFD]';

  const bulletColor = status === 'Completed' 
    ? 'bg-green-500' 
    : status === 'Pending' 
      ? 'bg-red-500' 
      : 'bg-[#061E8A]';

  const avatarBg = status === 'Completed' 
    ? 'bg-gray-100 text-gray-600' 
    : status === 'Pending' 
      ? 'bg-gray-150 text-gray-700' 
      : 'bg-[#EAF6FF] text-[#061E8A]';

  return {
    id: plan.id,
    pid: plan.patientCode,
    name: name,
    initials: initials,
    diagnosis: plan.diagnosis,
    therapyType: plan.therapyType,
    frequency: plan.frequency,
    startDate: plan.startDate,
    endDate: plan.endDate,
    goals: plan.goals ? plan.goals.split(',').map(g => g.trim()) : [],
    status: status,
    statusClass: statusClass,
    bulletColor: bulletColor,
    avatarBg: avatarBg,
    lastSession: plan.lastSession || 'No sessions logged yet',
    sparkHeights: generateSparkHeights(plan.id),
    sparkColor: bulletColor
  };
};

export const getTherapyPlans = async () => {
  const response = await requestDoctorApi((base, headers) => axios.get(buildUrl(base, API_PATH), {
    headers: { ...headers },
    timeout: 5000
  }));
  return Array.isArray(response.data) ? response.data.map(mapTherapyPlan) : [];
};

export const createTherapyPlan = async (payload) => {
  const response = await requestDoctorApi((base, headers) => axios.post(buildUrl(base, API_PATH), payload, {
    headers: { ...headers },
    timeout: 5000
  }));
  return mapTherapyPlan(response.data);
};
