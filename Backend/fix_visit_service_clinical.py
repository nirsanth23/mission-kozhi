import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/service/PatientVisitService.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace findByVisit_VisitId logic
old_logic = """        // Fetch clinical notes instead of old doctor visit notes
        List<DoctorVisitNoteDto> notes = clinicalNoteObservationRepository.findByVisit_VisitId(visitId)
            .stream()"""

new_logic = """        // Fetch clinical notes instead of old doctor visit notes
        List<DoctorVisitNoteDto> notes = clinicalNoteObservationRepository.findByPatientCode(visit.getPatientCode())
            .stream()
            .filter(n -> n.getCreatedAt() != null && n.getCreatedAt().toLocalDate().equals(visit.getVisitDate()))"""

content = content.replace(old_logic, new_logic)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
