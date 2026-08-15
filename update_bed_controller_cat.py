import sys

file_path = 'Backend/src/main/java/com/hms/Backend/admin/controller/BedController.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

new_populate_logic = """
    private void autoPopulateDepartment(Bed bed) {
        // ALWAYS auto-populate based on database relations to ensure accuracy
        String assignedDept = null;
        String assignedCategory = null;
        Ward matchedWard = null;
        
        // 1. Try to fetch strictly by bed's wardId first
        if (bed.getWardId() != null) {
            Optional<Ward> wardOpt = wardRepository.findById(bed.getWardId());
            if (wardOpt.isPresent()) {
                matchedWard = wardOpt.get();
            }
        }
        
        // 2. Try to fetch by bed's wardUnit if wardId didn't work
        if (matchedWard == null && bed.getWardUnit() != null && !bed.getWardUnit().trim().isEmpty()) {
            Optional<Ward> wardOpt = wardRepository.findByNameIgnoreCase(bed.getWardUnit().trim());
            if (wardOpt.isPresent()) {
                matchedWard = wardOpt.get();
            }
        }
        
        // Extract info from matched ward
        if (matchedWard != null) {
            assignedCategory = matchedWard.getCategory(); // Root category from Ward
            
            if (matchedWard.getDepartmentName() != null && !matchedWard.getDepartmentName().trim().isEmpty()) {
                assignedDept = matchedWard.getDepartmentName();
            } else if (matchedWard.getDepartmentId() != null) {
                Optional<Department> dOpt = departmentRepository.findById(matchedWard.getDepartmentId());
                if (dOpt.isPresent()) {
                    assignedDept = dOpt.get().getName();
                }
            }
        }
        
        // 3. Fallback for department if Ward didn't give it, try bed's direct departmentId
        if (assignedDept == null && bed.getDepartmentId() != null) {
            Optional<Department> deptOpt = departmentRepository.findById(bed.getDepartmentId());
            if (deptOpt.isPresent()) {
                assignedDept = deptOpt.get().getName();
            }
        }
        
        if (assignedDept == null) {
            assignedDept = "Unassigned"; 
        }
        if (assignedCategory == null) {
            assignedCategory = "Unassigned";
        }
        
        bed.setDepartment(assignedDept);
        bed.setDepartmentCategory(assignedCategory);
    }
"""

# Replace the old autoPopulateDepartment method
start_idx = content.find("private void autoPopulateDepartment(Bed bed) {")
if start_idx != -1:
    content = content[:start_idx] + new_populate_logic.strip() + "\n\n}"

# We also need to add bed.setDepartmentCategory(bedDetails.getDepartmentCategory()); to the updateBed method so frontend can explicitly pass it if needed
content = content.replace(
    "bed.setDepartment(bedDetails.getDepartment());",
    "bed.setDepartment(bedDetails.getDepartment());\n                    bed.setDepartmentCategory(bedDetails.getDepartmentCategory());"
)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated BedController with departmentCategory logic")
