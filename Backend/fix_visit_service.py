import os
import re

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/service/PatientVisitService.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add imports
imports = """import com.hms.Backend.doctor.repository.ClinicalNoteObservationRepository;
import com.hms.Backend.doctor.model.ClinicalNoteObservation;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;"""
content = content.replace("import com.hms.Backend.doctor.repository.*;", "import com.hms.Backend.doctor.repository.*;\n" + imports)

# Add autowired
autowireds = """
    @Autowired
    private ClinicalNoteObservationRepository clinicalNoteObservationRepository;

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;
"""
content = content.replace("    @Autowired\n    private DoctorVisitNoteRepository doctorVisitNoteRepository;", "    @Autowired\n    private DoctorVisitNoteRepository doctorVisitNoteRepository;" + autowireds)

# Update getVisitDetails
old_get_visit = """        List<DoctorVisitNoteDto> notes = doctorVisitNoteRepository.findByVisitIdOrderByCreatedAtDesc(visitId)
            .stream()
            .map(n -> {
                DoctorVisitNoteDto noteDto = new DoctorVisitNoteDto();
                noteDto.setId(n.getId());
                noteDto.setNoteText(n.getNoteText());
                noteDto.setCreatedAt(n.getCreatedAt());
                noteDto.setAttachments(n.getAttachments().stream()
                    .map(this::toNoteAttachmentDto)
                    .toList());
                return noteDto;
            })
            .toList();
        detailsDto.setNotes(notes);"""

new_get_visit = """        // Fetch allergies
        if (visit.getPatientCode() != null) {
            patientRegistrationRepository.findById(visit.getPatientCode()).ifPresent(patient -> {
                detailsDto.setAllergies(patient.getAllergies());
            });
        }

        // Fetch clinical notes instead of old doctor visit notes
        List<DoctorVisitNoteDto> notes = clinicalNoteObservationRepository.findByVisit_VisitId(visitId)
            .stream()
            .map(n -> {
                DoctorVisitNoteDto noteDto = new DoctorVisitNoteDto();
                noteDto.setId(n.getId());
                noteDto.setNoteText(n.getNoteText());
                noteDto.setCreatedAt(n.getCreatedAt());
                
                // Map attachments
                noteDto.setAttachments(n.getAttachments().stream()
                    .map(att -> {
                        DoctorVisitNoteAttachmentDto attDto = new DoctorVisitNoteAttachmentDto();
                        attDto.setId(att.getId());
                        attDto.setFileName(att.getFileName());
                        attDto.setFileType(att.getFileType());
                        attDto.setFileData(att.getFileData());
                        return attDto;
                    })
                    .toList());
                return noteDto;
            })
            // Sort by createdAt desc
            .sorted((n1, n2) -> n2.getCreatedAt().compareTo(n1.getCreatedAt()))
            .toList();
        detailsDto.setNotes(notes);"""

content = content.replace(old_get_visit, new_get_visit)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
