import os

# Fix clinicalNotesApi.js
filepath = 'Frontend/src/features/doctor/api/clinicalNotesApi.js'
content = """import axios from 'axios';

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch {
    return {};
  }
};

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081').trim();

export const addClinicalNote = async (patientCode, noteData) => {
  const response = await axios.post(`${API_BASE_URL}/api/clinical-notes/patient/${patientCode}`, noteData, {
    headers: getAuthHeader(),
  });
  return response.data;
};
"""

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

# Fix patientsApi.js
patients_path = 'Frontend/src/features/doctor/api/patientsApi.js'
with open(patients_path, 'r', encoding='utf-8') as f:
    patients_content = f.read()

patients_content = patients_content.replace(
    "`http://localhost:8080/api/patients/${patientCode}/allergies`", 
    "`${API_BASE_CANDIDATES[0] || 'http://localhost:8081'}/api/patients/${patientCode}/allergies`"
)

with open(patients_path, 'w', encoding='utf-8') as f:
    f.write(patients_content)
