import re
file_path = "Backend/src/main/java/com/hms/Backend/nurse/controller/NurseContextController.java"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace getMyWardPatients logic
search_str = """              if (context.getAssignedWardCode() == null || context.getAssignedWardCode().isEmpty()) {
                  return ResponseEntity.ok(new ArrayList<>());
              }
              
              // Fetch active inpatients in the assigned ward
              List<DoctorInpatient> activeInpatients = doctorInpatientRepository.findActiveByWard(context.getAssignedWardCode());"""

replacement = """              java.util.List<String> allCodes = context.getAllAssignedWardCodes();
              List<DoctorInpatient> activeInpatients;
              if (allCodes == null || allCodes.isEmpty()) {
                  if (context.getAssignedWardCode() != null && !context.getAssignedWardCode().isEmpty()) {
                      activeInpatients = doctorInpatientRepository.findActiveByWard(context.getAssignedWardCode());
                  } else {
                      return ResponseEntity.ok(new ArrayList<>());
                  }
              } else {
                  activeInpatients = doctorInpatientRepository.findActiveByWardsIn(allCodes);
              }"""

content = content.replace(search_str, replacement)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated NurseContextController.java")
