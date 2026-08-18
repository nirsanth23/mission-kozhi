import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/repository/ClinicalNoteObservationRepository.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("findByVisitId(Long visitId);", "findByVisit_VisitId(Long visitId);")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
