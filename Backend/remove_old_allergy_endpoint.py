import os
import re

filepath = 'Backend/src/main/java/com/hms/Backend/receptionist/controller/PatientRegistrationController.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Use regex to remove updateAllergies method
pattern = re.compile(r'\s*@Auditable\(action = "UPDATE_PATIENT_ALLERGIES", module = "Reception"\)\s*@PutMapping\("/\{patientCode\}/allergies"\)\s*public ResponseEntity<PatientRegistration> updateAllergies\(.*?\).*?return ResponseEntity\.ok\(updated\);\s*\}', re.DOTALL)
content = re.sub(pattern, '', content)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
