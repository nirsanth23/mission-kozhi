import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/repository/ClinicalNoteObservationRepository.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace findByVisit_VisitId with findByPatientCode
content = content.replace("List<ClinicalNoteObservation> findByVisit_VisitId(Long visitId);", "List<ClinicalNoteObservation> findByPatientCode(String patientCode);")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
