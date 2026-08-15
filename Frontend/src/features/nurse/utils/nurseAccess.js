export const getSidebarItemsForAssignment = (assignmentType, hasReliableContext, defaultItems) => {
  const filterPaths = (paths) => defaultItems.filter(item => item.isHeader || paths.includes(item.path));

  if (!hasReliableContext) {
    // keep the previous normal 7-item sidebar fallback:
    return filterPaths(['/nurse', '/nurse/beds', '/nurse/patients', '/nurse/schedule', '/nurse/inventory', '/nurse/supply-request', '/nurse/settings']);
  }

  switch (assignmentType) {
    case 'HEAD_NURSE':
      return filterPaths(['/nurse', '/nurse/schedule', '/nurse/head-nurse/schedule', '/nurse/head-nurse/ward-incharge', '/nurse/beds', '/nurse/notifications']);
    case 'WARD_INCHARGE_NURSE':
      return filterPaths(['/nurse', '/nurse/beds', '/nurse/patients', '/nurse/vitals', '/nurse/daily-notes', '/nurse/patient-transfer', '/nurse/discharge-management', '/nurse/schedule', '/nurse/notifications', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges', '/nurse/food-requests', '/nurse/settings']);
    case 'STAFF_NURSE':
    case 'WARD_NURSE':
      return filterPaths(['/nurse', '/nurse/beds', '/nurse/patients', '/nurse/vitals', '/nurse/daily-notes', '/nurse/schedule', '/nurse/notifications', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges', '/nurse/settings']);
    case 'ICU_INCHARGE_NURSE':
      return filterPaths(['/nurse', '/nurse/beds', '/nurse/patients', '/nurse/vitals', '/nurse/daily-notes', '/nurse/schedule', '/nurse/notifications', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges', '/nurse/food-requests', '/nurse/settings']);
    case 'ICU_NURSE':
      return filterPaths(['/nurse', '/nurse/beds', '/nurse/patients', '/nurse/vitals', '/nurse/daily-notes', '/nurse/schedule', '/nurse/notifications', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges', '/nurse/settings']);
    case 'OT_NURSE':
      return filterPaths(['/nurse', '/nurse/ot-schedule', '/nurse/daily-notes', '/nurse/schedule', '/nurse/notifications', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges', '/nurse/settings']);
    case 'DRESSING_NURSE':
      return filterPaths(['/nurse', '/nurse/dressing-requests', '/nurse/patients', '/nurse/daily-notes', '/nurse/schedule', '/nurse/notifications', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges', '/nurse/settings']);
    case 'OUTPATIENT_NURSE':
    case 'OUTPATIENT_ASSISTANT_NURSE':
      return filterPaths(['/nurse', '/nurse/patients', '/nurse/vitals', '/nurse/schedule', '/nurse/notifications', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges', '/nurse/settings']);
    case 'GENERAL_NURSE':
    default:
      return filterPaths(['/nurse', '/nurse/schedule', '/nurse/notifications', '/nurse/inventory', '/nurse/supply-request', '/nurse/settings']);
  }
};

export const canAccessNurseRoute = (path, assignmentType, hasReliableContext) => {
  if (!hasReliableContext) return true; // Fail open
  
  const baseRoutes = ['/nurse', '/nurse/settings', '/nurse/notifications', '/nurse/admissions', '/nurse/ward-admission'];
  if (baseRoutes.includes(path) || path === '/nurse/') return true;

  switch (assignmentType) {
    case 'HEAD_NURSE':
      return ['/nurse/beds', '/nurse/schedule', '/nurse/physicians', '/nurse/head-nurse/ward-incharge', '/nurse/head-nurse/schedule'].some(p => path.startsWith(p));
    case 'WARD_INCHARGE_NURSE':
      return ['/nurse/beds', '/nurse/patients', '/nurse/schedule', '/nurse/inventory', '/nurse/vitals', '/nurse/daily-notes', '/nurse/patient-transfer', '/nurse/inpatient-services', '/nurse/discharge-management', '/nurse/emergency-beds', '/nurse/supply-request', '/nurse/service-charges', '/nurse/food-requests'].some(p => path.startsWith(p));
    case 'STAFF_NURSE':
    case 'WARD_NURSE':
      return ['/nurse/beds', '/nurse/patients', '/nurse/schedule', '/nurse/vitals', '/nurse/daily-notes', '/nurse/patient-transfer', '/nurse/inpatient-services', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges'].some(p => path.startsWith(p));
    case 'ICU_INCHARGE_NURSE':
      return ['/nurse/beds', '/nurse/patients', '/nurse/vitals', '/nurse/daily-notes', '/nurse/schedule', '/nurse/emergency-beds', '/nurse/inpatient-services', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges', '/nurse/food-requests'].some(p => path.startsWith(p));
    case 'ICU_NURSE':
      return ['/nurse/beds', '/nurse/patients', '/nurse/vitals', '/nurse/daily-notes', '/nurse/schedule', '/nurse/emergency-beds', '/nurse/inpatient-services', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges'].some(p => path.startsWith(p));
    case 'OT_NURSE':
      return ['/nurse/ot-schedule', '/nurse/daily-notes', '/nurse/schedule', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges'].some(p => path.startsWith(p));
    case 'DRESSING_NURSE':
      return ['/nurse/patients', '/nurse/daily-notes', '/nurse/schedule', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges'].some(p => path.startsWith(p));
    case 'OUTPATIENT_NURSE':
    case 'OUTPATIENT_ASSISTANT_NURSE':
      return ['/nurse/patients', '/nurse/vitals', '/nurse/schedule', '/nurse/inventory', '/nurse/supply-request', '/nurse/service-charges'].some(p => path.startsWith(p));
    case 'GENERAL_NURSE':
    default:
      return ['/nurse/schedule', '/nurse/inventory', '/nurse/supply-request'].some(p => path.startsWith(p));
  }
};
