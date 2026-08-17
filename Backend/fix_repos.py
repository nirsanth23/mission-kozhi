import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/service/PatientTimelineService.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

import_regex = "import com.hms.Backend.doctor.model.DoctorReferral;"
correct_imports = """import com.hms.Backend.doctor.model.DoctorReferral;
import com.hms.Backend.doctor.model.ClinicalNoteObservation;
import com.hms.Backend.doctor.model.PatientAllergy;
import com.hms.Backend.doctor.repository.ClinicalNoteObservationRepository;
import com.hms.Backend.doctor.repository.PatientAllergyRepository;
import com.hms.Backend.doctor.dto.ClinicalNoteAttachmentDto;
import com.hms.Backend.doctor.model.ClinicalNoteAttachment;"""

if "import com.hms.Backend.doctor.model.ClinicalNoteObservation;" not in content:
    content = content.replace(import_regex, correct_imports)

inject_repos = """    @Autowired
    private DoctorReferralRepository referralRepository;

    @Autowired
    private ClinicalNoteObservationRepository clinicalNoteObservationRepository;

    @Autowired
    private PatientAllergyRepository patientAllergyRepository;"""

if "private ClinicalNoteObservationRepository clinicalNoteObservationRepository;" not in content:
    content = content.replace("    private final DoctorReferralRepository referralRepository;", "    private final DoctorReferralRepository referralRepository;\n    private final ClinicalNoteObservationRepository clinicalNoteObservationRepository;\n    private final PatientAllergyRepository patientAllergyRepository;")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
