import os

filepath = 'Frontend/src/features/doctor/pages/MedicalNotes.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("await updatePatientAllergies(patient.patientCode, allergyText.trim());", "await updatePatientAllergies(id, allergyText.trim());")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
