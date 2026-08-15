file_path = "Backend/src/main/java/com/hms/Backend/admin/controller/WardController.java"
with open(file_path, "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if "room.setWardUnit(ward.getName());" in line:
        insert_idx = i + 1
        break

new_lines = """
              // Assign department details from ward
              room.setDepartmentId(ward.getDepartmentId());
              if (ward.getDepartmentId() != null) {
                  departmentRepository.findById(ward.getDepartmentId()).ifPresent(dept -> {
                      room.setDepartment(dept.getName());
                      room.setDepartmentCategory(dept.getType());
                  });
              } else {
                  room.setDepartment("Unassigned");
                  room.setDepartmentCategory("Unassigned");
              }
"""
lines.insert(insert_idx, new_lines)

with open(file_path, "w", encoding="utf-8") as f:
    f.writelines(lines)

print("Updated WardController.java via script")
