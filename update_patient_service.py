import re
file_path = "Backend/src/main/java/com/hms/Backend/nurse/service/NursePatientService.java"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace getPatientsForNurse logic
search_str = """                if (assignedWardCode == null || assignedWardCode.isEmpty()) {
                    return java.util.Collections.emptyList();
                }
                
                inpatients = doctorInpatientRepository.findActiveByWard(assignedWardCode);"""

replacement = """                java.util.List<String> allCodes = context.getAllAssignedWardCodes();
                if (allCodes == null || allCodes.isEmpty()) {
                    if (assignedWardCode != null && !assignedWardCode.isEmpty()) {
                        inpatients = doctorInpatientRepository.findActiveByWard(assignedWardCode);
                    } else {
                        return java.util.Collections.emptyList();
                    }
                } else {
                    inpatients = doctorInpatientRepository.findActiveByWardsIn(allCodes);
                }"""

content = content.replace(search_str, replacement)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated NursePatientService.java")
