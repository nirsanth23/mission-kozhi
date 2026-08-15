import re
file_path = "Backend/src/main/java/com/hms/Backend/nurse/service/NurseContextService.java"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Find where dto.setShiftAssignments is called
search_str = "dto.setShiftAssignments(activeShifts);"

replacement = """
        dto.setShiftAssignments(activeShifts);

        // Collect all assigned ward codes for today
        java.util.List<String> allCodes = new java.util.ArrayList<>();
        for (com.hms.Backend.admin.model.AdminDutyShiftAssignment a : todayAssignments) {
            if (nurseId.equals(a.getStaffId()) && a.getShift() != null && a.getShift().getUnit() != null) {
                String unitName = a.getShift().getUnit().getUnitName();
                String code = unitName;
                if (code.contains(" ")) {
                    code = code.substring(0, code.indexOf(" "));
                }
                if (!allCodes.contains(code)) {
                    allCodes.add(code);
                }
            }
        }
        dto.setAllAssignedWardCodes(allCodes);
"""

content = content.replace(search_str, replacement)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated NurseContextService.java")
