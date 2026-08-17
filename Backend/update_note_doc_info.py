import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/service/ClinicalNoteObservationService.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add dependencies
deps = """import com.hms.Backend.doctor.model.Doctor;
import com.hms.Backend.doctor.repository.DoctorRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import java.util.Optional;"""

if "DoctorRepository" not in content:
    content = content.replace("import org.springframework.stereotype.Service;", deps + "\nimport org.springframework.stereotype.Service;")
    
    inject = """    @Autowired
    private ClinicalNoteObservationRepository clinicalNoteObservationRepository;

    @Autowired
    private DoctorRepository doctorRepository;"""
    content = content.replace("    @Autowired\n    private ClinicalNoteObservationRepository clinicalNoteObservationRepository;", inject)

# Add logic
old_logic = """    @Transactional
    public ClinicalNoteObservation addClinicalNote(String patientCode, ClinicalNoteObservationRequestDto requestDto) {
        ClinicalNoteObservation note = new ClinicalNoteObservation();
        note.setPatientCode(patientCode);"""

new_logic = """    @Transactional
    public ClinicalNoteObservation addClinicalNote(String patientCode, ClinicalNoteObservationRequestDto requestDto) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String doctorId = (auth != null) ? auth.getName().trim() : "UNKNOWN";
        String doctorName = "Unknown Doctor";
        
        Optional<Doctor> doctorOpt = doctorRepository.findByDoctorId(doctorId);
        if (doctorOpt.isPresent()) {
            doctorName = doctorOpt.get().getName();
        }

        ClinicalNoteObservation note = new ClinicalNoteObservation();
        note.setPatientCode(patientCode);
        note.setDoctorId(doctorId);
        note.setDoctorName(doctorName);"""

content = content.replace(old_logic, new_logic)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
