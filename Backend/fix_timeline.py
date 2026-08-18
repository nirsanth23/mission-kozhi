import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/service/PatientTimelineService.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Let's fix the whole file by searching and replacing properly.
import_regex = "import com.hms.Backend.doctor.model.DoctorReferral;"
correct_imports = """import com.hms.Backend.doctor.model.DoctorReferral;
import com.hms.Backend.doctor.model.ClinicalNoteObservation;
import com.hms.Backend.doctor.model.PatientAllergy;
import com.hms.Backend.doctor.repository.ClinicalNoteObservationRepository;
import com.hms.Backend.doctor.repository.PatientAllergyRepository;
import com.hms.Backend.doctor.dto.ClinicalNoteAttachmentDto;
import com.hms.Backend.doctor.model.ClinicalNoteAttachment;"""

# Inject the repo fields properly if missing.
inject_repos = """    @Autowired
    private DoctorReferralRepository referralRepository;

    @Autowired
    private ClinicalNoteObservationRepository clinicalNoteObservationRepository;

    @Autowired
    private PatientAllergyRepository patientAllergyRepository;"""

if "private ClinicalNoteObservationRepository clinicalNoteObservationRepository;" not in content:
    content = content.replace("    @Autowired\n    private DoctorReferralRepository referralRepository;", inject_repos)

if "import com.hms.Backend.doctor.model.PatientAllergy;" not in content:
    content = content.replace(import_regex, correct_imports)

# Fix the incompatible types compilation errors
content = content.replace("PatientTimelineDto dto = new PatientTimelineDto();", "PatientTimelineDto dto = new PatientTimelineDto();")

# The issue was in `getDetailedPatientTimeline` logic I added, wait no I added it twice? Let me just write the correct content to the file.
