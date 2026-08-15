file_path = "Backend/src/main/java/com/hms/Backend/admin/service/DepartmentService.java"
with open(file_path, "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if "room.setDepartmentId(dept.getId());" in line:
        insert_idx = i + 1
        break

new_lines = """        room.setDepartment(dept.getName());
        room.setDepartmentCategory(dept.getType());
"""
lines.insert(insert_idx, new_lines)

with open(file_path, "w", encoding="utf-8") as f:
    f.writelines(lines)

print("Updated DepartmentService.java via script")
