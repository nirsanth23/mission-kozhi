import os

filepath = 'Frontend/src/features/doctor/api/patientsApi.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

old_logic = """export const updatePatientAllergies = async (patientCode, allergies) => {
  const response = await axios.put(`${API_BASE_CANDIDATES[0] || 'http://localhost:8081'}/api/patients/${patientCode}/allergies`, { allergies }, {
    headers: getAuthHeader(),
  });
  return response.data;
};"""

new_logic = """export const updatePatientAllergies = async (patientCode, allergies) => {
  const response = await axios.post(`${API_BASE_CANDIDATES[0] || 'http://localhost:8081'}/api/allergies/patient/${patientCode}`, { allergies }, {
    headers: getAuthHeader(),
  });
  return response.data;
};"""

content = content.replace(old_logic, new_logic)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
