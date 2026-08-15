import re
file_path = "Backend/src/main/java/com/hms/Backend/admin/controller/WardController.java"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace createRoomInWard logic
search_str = """              Ward ward = wardOpt.get();
              room.setWardId(ward.getId());
              room.setWardUnit(ward.getName());
              if (room.getStatus() == null) room.setStatus("Available");"""

replacement = """              Ward ward = wardOpt.get();
              room.setWardId(ward.getId());
              room.setWardUnit(ward.getName());
              
              // Map department info from the ward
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
              
              if (room.getStatus() == null) room.setStatus("Available");"""

if search_str in content:
    content = content.replace(search_str, replacement)
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Updated WardController.java createRoomInWard")
else:
    print("Could not find target string in WardController.java")

