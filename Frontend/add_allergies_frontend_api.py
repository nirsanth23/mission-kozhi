import os

filepath = 'Frontend/src/features/doctor/api/patientsApi.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

update_allergies_fn = """
export const updatePatientAllergies = async (patientCode, allergies) => {
  const response = await axios.put(`${BASE_URL}/${patientCode}/allergies`, { allergies }, {
    headers: getAuthHeader(),
  });
  return response.data;
};
"""

if "updatePatientAllergies" not in content:
    content = content + update_allergies_fn
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
