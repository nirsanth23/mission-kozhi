import os

files = [
    'Backend/src/main/java/com/hms/Backend/doctor/service/ClinicalNoteObservationService.java',
    'Backend/src/main/java/com/hms/Backend/doctor/service/PatientAllergyService.java'
]

for filepath in files:
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    content = content.replace("import com.hms.Backend.doctor.model.Doctor;", "import com.hms.Backend.admin.model.Doctor;")
    content = content.replace("import com.hms.Backend.doctor.repository.DoctorRepository;", "import com.hms.Backend.admin.repository.DoctorRepository;")

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
