import os
import re

# Update PatientRegistrationService.java
service_path = 'Backend/src/main/java/com/hms/Backend/receptionist/service/PatientRegistrationService.java'
with open(service_path, 'r', encoding='utf-8') as f:
    service_content = f.read()

update_allergies_method = """
    public PatientRegistration updateAllergies(String patientCode, String allergies) {
        PatientRegistration patient = patientRegistrationRepository.findById(patientCode)
            .orElseThrow(() -> new RuntimeException("Patient not found with code: " + patientCode));
        patient.setAllergies(allergies);
        return patientRegistrationRepository.save(patient);
    }
"""

if "updateAllergies" not in service_content:
    # Insert before the last closing brace
    service_content = service_content.rsplit('}', 1)[0] + update_allergies_method + "\n}"
    with open(service_path, 'w', encoding='utf-8') as f:
        f.write(service_content)


# Update PatientRegistrationController.java
controller_path = 'Backend/src/main/java/com/hms/Backend/receptionist/controller/PatientRegistrationController.java'
with open(controller_path, 'r', encoding='utf-8') as f:
    controller_content = f.read()

put_allergies_endpoint = """
    @Auditable(action = "UPDATE_PATIENT_ALLERGIES", module = "Reception")
    @PutMapping("/{patientCode}/allergies")
    public ResponseEntity<PatientRegistration> updateAllergies(
            @PathVariable String patientCode,
            @RequestBody Map<String, String> payload) {
        String allergies = payload.get("allergies");
        PatientRegistration updated = patientRegistrationService.updateAllergies(patientCode, allergies);
        return ResponseEntity.ok(updated);
    }
"""

if "updateAllergies" not in controller_content:
    # Insert before the last closing brace
    controller_content = controller_content.rsplit('}', 1)[0] + put_allergies_endpoint + "\n}"
    with open(controller_path, 'w', encoding='utf-8') as f:
        f.write(controller_content)
