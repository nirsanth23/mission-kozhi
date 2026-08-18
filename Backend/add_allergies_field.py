import os

filepath = 'Backend/src/main/java/com/hms/Backend/receptionist/model/PatientRegistration.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add allergies field if not exists
if "private String allergies;" not in content:
    # Let's add it before createdAt
    content = content.replace("    @CreationTimestamp", "    @Column(name = \"allergies\", columnDefinition = \"TEXT\")\n    private String allergies;\n\n    @CreationTimestamp")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
