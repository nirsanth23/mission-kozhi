import os

filepath = 'Backend/src/main/java/com/hms/Backend/receptionist/service/PatientRegistrationService.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace findById with findByPatientId
old_logic = """    public PatientRegistration updateAllergies(String patientCode, String allergies) {
        PatientRegistration patient = patientRegistrationRepository.findById(patientCode)
            .orElseThrow(() -> new RuntimeException("Patient not found with code: " + patientCode));
        patient.setAllergies(allergies);"""

new_logic = """    public PatientRegistration updateAllergies(String patientCode, String allergies) {
        PatientRegistration patient = patientRegistrationRepository.findByPatientId(patientCode)
            .orElseThrow(() -> new RuntimeException("Patient not found with code: " + patientCode));
        patient.setAllergies(allergies);"""

content = content.replace(old_logic, new_logic)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
