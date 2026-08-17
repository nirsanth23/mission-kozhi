import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/model/ClinicalNoteObservation.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace visit with patientCode
old_visit = """    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "visit_id", nullable = false)
    @JsonIgnore
    private PatientVisit visit;"""

new_patient = """    @Column(name = "patient_code", nullable = false)
    private String patientCode;"""

content = content.replace(old_visit, new_patient)

# Remove import PatientVisit if it exists
content = content.replace("import com.hms.Backend.doctor.model.PatientVisit;", "")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
