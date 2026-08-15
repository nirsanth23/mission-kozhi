file_path = "Backend/src/main/java/com/hms/Backend/doctor/repository/DoctorInpatientRepository.java"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

bad_str = """    @org.springframework.data.jpa.repository.Query(\"\"\"
        SELECT i FROM DoctorInpatient i
        WHERE i.ward = :ward
        AND LOWER(i.status) NOT IN ('discharged', 'cancelled', 'completed', 'transferred_out')
        ORDER BY i.admissionDate DESC
    \"\"\")
    
    @org.springframework.data.jpa.repository.Query(\"\"\"
        SELECT i FROM DoctorInpatient i
        WHERE i.ward IN :wards
        AND LOWER(i.status) NOT IN ('discharged', 'cancelled', 'completed', 'transferred_out')
        ORDER BY i.admissionDate DESC
    \"\"\")
    java.util.List<DoctorInpatient> findActiveByWardsIn(@org.springframework.data.repository.query.Param("wards") java.util.List<String> wards);

    java.util.List<DoctorInpatient> findActiveByWard(@org.springframework.data.repository.query.Param("ward") String ward);"""

good_str = """    @org.springframework.data.jpa.repository.Query(\"\"\"
        SELECT i FROM DoctorInpatient i
        WHERE i.ward = :ward
        AND LOWER(i.status) NOT IN ('discharged', 'cancelled', 'completed', 'transferred_out')
        ORDER BY i.admissionDate DESC
    \"\"\")
    java.util.List<DoctorInpatient> findActiveByWard(@org.springframework.data.repository.query.Param("ward") String ward);

    @org.springframework.data.jpa.repository.Query(\"\"\"
        SELECT i FROM DoctorInpatient i
        WHERE i.ward IN :wards
        AND LOWER(i.status) NOT IN ('discharged', 'cancelled', 'completed', 'transferred_out')
        ORDER BY i.admissionDate DESC
    \"\"\")
    java.util.List<DoctorInpatient> findActiveByWardsIn(@org.springframework.data.repository.query.Param("wards") java.util.List<String> wards);"""

content = content.replace(bad_str, good_str)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Fixed syntax error")
