import sys

runner_path = 'Backend/src/main/java/com/hms/Backend/admin/config/BedDataMigrationRunner.java'
controller_path = 'Backend/src/main/java/com/hms/Backend/admin/controller/BedController.java'

new_logic = """
            String assignedDept = "Unassigned";
            String assignedCategory = "Unassigned";
            Department matchedDepartment = null;

            // 1. Try to fetch strictly by bed's departmentId
            if (bed.getDepartmentId() != null) {
                Optional<Department> deptOpt = departmentRepository.findById(bed.getDepartmentId());
                if (deptOpt.isPresent()) {
                    matchedDepartment = deptOpt.get();
                }
            }

            // 2. Try to fetch by bed's wardId/wardUnit if departmentId didn't work
            if (matchedDepartment == null) {
                Ward matchedWard = null;
                if (bed.getWardId() != null) {
                    Optional<Ward> wardOpt = wardRepository.findById(bed.getWardId());
                    if (wardOpt.isPresent()) {
                        matchedWard = wardOpt.get();
                    }
                }
                if (matchedWard == null && bed.getWardUnit() != null && !bed.getWardUnit().trim().isEmpty()) {
                    Optional<Ward> wardOpt = wardRepository.findByNameIgnoreCase(bed.getWardUnit().trim());
                    if (wardOpt.isPresent()) {
                        matchedWard = wardOpt.get();
                    }
                }
                
                if (matchedWard != null && matchedWard.getDepartmentId() != null) {
                    Optional<Department> dOpt = departmentRepository.findById(matchedWard.getDepartmentId());
                    if (dOpt.isPresent()) {
                        matchedDepartment = dOpt.get();
                    }
                }
            }

            // Extract name and type from matched Department
            if (matchedDepartment != null) {
                assignedDept = matchedDepartment.getName();
                assignedCategory = matchedDepartment.getType();
            }
"""

with open(runner_path, 'r', encoding='utf-8') as f:
    r_content = f.read()

# Replace the body in runner
start_sig = "String assignedDept = null;\n            String assignedCategory = null;\n            Ward matchedWard = null;"
end_sig = "if (assignedDept == null) {"

if start_sig in r_content and end_sig in r_content:
    p1 = r_content.find(start_sig)
    p2 = r_content.find(end_sig)
    r_content = r_content[:p1] + new_logic.strip() + "\n            \n            " + r_content[p2:]
    
    # remove the redundant fallback checks which are handled in new logic
    r_content = r_content.replace("""if (assignedDept == null) {
                assignedDept = "Unassigned"; 
            }
            if (assignedCategory == null) {
                assignedCategory = "Unassigned";
            }""", "")

with open(runner_path, 'w', encoding='utf-8') as f:
    f.write(r_content)


with open(controller_path, 'r', encoding='utf-8') as f:
    c_content = f.read()

c_logic = """
    private void autoPopulateDepartment(Bed bed) {
""" + new_logic + """
        bed.setDepartment(assignedDept);
        bed.setDepartmentCategory(assignedCategory);
    }
"""

start_idx = c_content.find("private void autoPopulateDepartment(Bed bed) {")
if start_idx != -1:
    c_content = c_content[:start_idx] + c_logic.strip() + "\n\n}"

with open(controller_path, 'w', encoding='utf-8') as f:
    f.write(c_content)

print("Updated both Runner and Controller to strictly use department.getType()")
