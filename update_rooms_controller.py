import re
file_path = "Backend/src/main/java/com/hms/Backend/nurse/controller/NurseContextController.java"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace getMyWardRooms logic
search_str = """              if (context.getAssignedWardCode() == null || context.getAssignedWardCode().isEmpty()) {
                  return ResponseEntity.ok(new ArrayList<>());
              }
              
              List<Bed> beds = bedRepository.findByWardUnit(context.getAssignedWardCode());"""

replacement = """              java.util.List<String> allCodes = context.getAllAssignedWardCodes();
              List<Bed> beds;
              if (allCodes == null || allCodes.isEmpty()) {
                  if (context.getAssignedWardCode() != null && !context.getAssignedWardCode().isEmpty()) {
                      beds = bedRepository.findByWardUnit(context.getAssignedWardCode());
                  } else {
                      return ResponseEntity.ok(new ArrayList<>());
                  }
              } else {
                  beds = bedRepository.findByWardUnitIn(allCodes);
              }"""

content = content.replace(search_str, replacement)

# Fix dto.setRoom
content = content.replace("dto.setRoom(context.getAssignedWardCode());", "dto.setRoom(inpatient.getWard());")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated NurseContextController.java rooms")
