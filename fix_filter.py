file_path = "Frontend/src/features/nurse/pages/NurseServiceCharges.jsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

target = "const pts = allPts.filter(p => patientType === 'INPATIENT' ? p.admissionDate : !p.admissionDate);"
replacement = "const pts = allPts; // The backend already scopes patients strictly based on nurse role"

content = content.replace(target, replacement)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Fixed patient filter in NurseServiceCharges.jsx")
