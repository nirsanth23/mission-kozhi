import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/service/PatientTimelineService.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

timeline_logic = """        // 10. Medical Notes
        List<ClinicalNoteObservation> medicalNotes = clinicalNoteObservationRepository.findByPatientCodeOrderByCreatedAtDesc(patientCode);
        for (ClinicalNoteObservation note : medicalNotes) {
            PatientTimelineDto dto = new PatientTimelineDto();
            dto.setEventType("medical note");
            dto.setTimestamp(note.getCreatedAt());
            dto.setDescription("Medical note added by " + note.getDoctorName());
            timeline.add(dto);
        }

        // 11. Allergies
        List<PatientAllergy> allergies = patientAllergyRepository.findByPatientId(patientCode);
        for (PatientAllergy allergy : allergies) {
            PatientTimelineDto dto = new PatientTimelineDto();
            dto.setEventType("allergy");
            dto.setTimestamp(allergy.getCreatedAt());
            dto.setDescription("Allergy recorded by " + allergy.getDoctorName());
            timeline.add(dto);
        }

        Collections.sort(timeline);"""

content = content.replace("        Collections.sort(timeline);", timeline_logic, 1)

detailed_logic = """        // 10. Medical Notes
        List<ClinicalNoteObservation> detailedMedicalNotes = clinicalNoteObservationRepository.findByPatientCodeOrderByCreatedAtDesc(patientCode);
        for (ClinicalNoteObservation note : detailedMedicalNotes) {
            PatientVisitDetailedTimelineDto dto = new PatientVisitDetailedTimelineDto();
            dto.setEventType("medical note");
            dto.setTimestamp(note.getCreatedAt());
            dto.setDescription("Medical note added by " + note.getDoctorName());
            dto.setMedicalNoteText(note.getNoteText());
            dto.setMedicalNoteDoctorName(note.getDoctorName());
            if (note.getAttachments() != null) {
                dto.setMedicalNoteAttachments(note.getAttachments().stream().map(att -> {
                    ClinicalNoteAttachmentDto attDto = new ClinicalNoteAttachmentDto();
                    attDto.setFileName(att.getFileName());
                    attDto.setFileType(att.getFileType());
                    attDto.setFileData(att.getFileData());
                    return attDto;
                }).toList());
            }
            timeline.add(dto);
        }

        // 11. Allergies
        List<PatientAllergy> detailedAllergies = patientAllergyRepository.findByPatientId(patientCode);
        for (PatientAllergy allergy : detailedAllergies) {
            PatientVisitDetailedTimelineDto dto = new PatientVisitDetailedTimelineDto();
            dto.setEventType("allergy");
            dto.setTimestamp(allergy.getCreatedAt());
            dto.setDescription("Allergy recorded by " + allergy.getDoctorName());
            dto.setAllergyDetails(allergy.getAllergyDetails());
            dto.setAllergyDoctorName(allergy.getDoctorName());
            timeline.add(dto);
        }

        Collections.sort(timeline);"""

content = content.replace("        Collections.sort(timeline);", detailed_logic, 1)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
