import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/service/ClinicalNoteObservationService.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Inject DoctorRepository
inject = """    @Autowired
    private ClinicalNoteObservationRepository clinicalNoteObservationRepository;

    @Autowired
    private DoctorRepository doctorRepository;"""

content = content.replace("    @Autowired\n    private ClinicalNoteObservationRepository clinicalNoteObservationRepository;", inject)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
