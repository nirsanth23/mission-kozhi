import sys

file_path = 'Backend/src/main/java/com/hms/Backend/admin/repository/AdminDutyShiftAssignmentRepository.java'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

methods = """
    @Query("SELECT a FROM AdminDutyShiftAssignment a WHERE a.staffId = :staffId AND a.dutyDate = :date")
    java.util.List<AdminDutyShiftAssignment> findByStaffIdAndDutyDate(@org.springframework.data.repository.query.Param("staffId") String staffId, @org.springframework.data.repository.query.Param("date") java.time.LocalDate date);

    @Query("SELECT a FROM AdminDutyShiftAssignment a WHERE a.staffId = :staffId AND a.dutyDate < :date")
    java.util.List<AdminDutyShiftAssignment> findByStaffIdAndDutyDateBefore(@org.springframework.data.repository.query.Param("staffId") String staffId, @org.springframework.data.repository.query.Param("date") java.time.LocalDate date);

    @Query("SELECT a FROM AdminDutyShiftAssignment a WHERE a.staffId = :staffId AND a.dutyDate > :date")
    java.util.List<AdminDutyShiftAssignment> findByStaffIdAndDutyDateAfter(@org.springframework.data.repository.query.Param("staffId") String staffId, @org.springframework.data.repository.query.Param("date") java.time.LocalDate date);
}
"""

if "findByStaffIdAndDutyDate" not in content:
    content = content.replace("}", methods)
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Added methods to repository.")
else:
    print("Methods already exist.")
