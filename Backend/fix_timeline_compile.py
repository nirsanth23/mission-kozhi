import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/service/PatientTimelineService.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add import if missing
if "import com.hms.Backend.doctor.dto.ClinicalNoteAttachmentDto;" not in content:
    content = content.replace("import com.hms.Backend.doctor.dto.PatientTimelineDto;", "import com.hms.Backend.doctor.dto.PatientTimelineDto;\nimport com.hms.Backend.doctor.dto.ClinicalNoteAttachmentDto;")

# Replace repository call
content = content.replace("clinicalNoteObservationRepository.findByPatientCodeOrderByCreatedAtDesc(patientCode)", "clinicalNoteObservationRepository.findByPatientCode(patientCode)")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
