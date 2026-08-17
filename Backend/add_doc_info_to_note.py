import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/model/ClinicalNoteObservation.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add fields
new_fields = """    @Column(name = "doctor_id", nullable = false)
    private String doctorId = "UNKNOWN";

    @Column(name = "doctor_name")
    private String doctorName;"""

content = content.replace("@Column(name = " + '"patient_code", nullable = false)' + "\n    private String patientCode;", "@Column(name = \"patient_code\", nullable = false)\n    private String patientCode;\n\n" + new_fields)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
