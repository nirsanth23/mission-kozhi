import os
import re

# PatientRegistration.java
filepath = 'Backend/src/main/java/com/hms/Backend/receptionist/model/PatientRegistration.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

content = re.sub(r'\s*@Column\(name = "allergies", columnDefinition = "TEXT"\)\s*private String allergies;', '', content)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

# PatientRegistrationService.java
service_path = 'Backend/src/main/java/com/hms/Backend/receptionist/service/PatientRegistrationService.java'
with open(service_path, 'r', encoding='utf-8') as f:
    service_content = f.read()

service_content = re.sub(r'\s*public PatientRegistration updateAllergies\(String patientCode, String allergies\).*?return patientRegistrationRepository\.save\(patient\);\s*\}', '', service_content, flags=re.DOTALL)

with open(service_path, 'w', encoding='utf-8') as f:
    f.write(service_content)
