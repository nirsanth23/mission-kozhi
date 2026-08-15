import re
file_path = "Backend/src/main/java/com/hms/Backend/doctor/repository/DoctorInpatientRepository.java"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

new_method = """
    @org.springframework.data.jpa.repository.Query(\"\"\"
        SELECT i FROM DoctorInpatient i
        WHERE i.ward IN :wards
        AND LOWER(i.status) NOT IN ('discharged', 'cancelled', 'completed', 'transferred_out')
        ORDER BY i.admissionDate DESC
    \"\"\")
    java.util.List<DoctorInpatient> findActiveByWardsIn(@org.springframework.data.repository.query.Param("wards") java.util.List<String> wards);
"""

if "findActiveByWardsIn" not in content:
    content = content.replace("java.util.List<DoctorInpatient> findActiveByWard", new_method + "\n    java.util.List<DoctorInpatient> findActiveByWard")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated DoctorInpatientRepository.java")
