file_path = "Frontend/src/features/nurse/pages/NursePatientList.jsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

old_code = """  const handleRowClick = (patientId) => {
    navigate(`/nurse/patient/${patientId}`);
  };"""

new_code = """  const handleRowClick = (patientId) => {
    navigate(`/nurse/inpatient-services?patientId=${patientId}`);
  };"""

if old_code in content:
    content = content.replace(old_code, new_code)
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Replaced handleRowClick in NursePatientList.jsx")
else:
    print("Could not find the old handleRowClick code.")
