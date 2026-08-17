import os

# Fix clinicalNotesApi.js
filepath = 'Frontend/src/features/doctor/api/clinicalNotesApi.js'
clean_content = """import axios from 'axios';

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch {
    return {};
  }
};

const BASE_URL = 'http://localhost:8080/api/clinical-notes';

export const addClinicalNote = async (visitId, noteData) => {
  const response = await axios.post(`${BASE_URL}/${visitId}`, noteData, {
    headers: getAuthHeader(),
  });
  return response.data;
};
"""

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(clean_content)

# Fix patientsApi.js
patients_path = 'Frontend/src/features/doctor/api/patientsApi.js'
with open(patients_path, 'r', encoding='utf-8') as f:
    patients_content = f.read()

patients_content = patients_content.replace(
    "`${BASE_URL}/${patientCode}/allergies`", 
    "`http://localhost:8080/api/patients/${patientCode}/allergies`"
)

with open(patients_path, 'w', encoding='utf-8') as f:
    f.write(patients_content)
