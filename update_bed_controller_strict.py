import sys

file_path = 'Backend/src/main/java/com/hms/Backend/admin/controller/BedController.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Add Ward and WardRepository imports
content = content.replace("import com.hms.Backend.admin.model.Department;", "import com.hms.Backend.admin.model.Department;\nimport com.hms.Backend.admin.model.Ward;\nimport com.hms.Backend.admin.repository.WardRepository;")

# Inject WardRepository into constructor
content = content.replace("private final DepartmentRepository departmentRepository;", "private final DepartmentRepository departmentRepository;\n    private final WardRepository wardRepository;")
content = content.replace(
    "public BedController(BedRepository bedRepository, com.hms.Backend.admin.service.WardService wardService, DepartmentRepository departmentRepository) {",
    "public BedController(BedRepository bedRepository, com.hms.Backend.admin.service.WardService wardService, DepartmentRepository departmentRepository, WardRepository wardRepository) {"
)
content = content.replace(
    "this.departmentRepository = departmentRepository;",
    "this.departmentRepository = departmentRepository;\n        this.wardRepository = wardRepository;"
)

# Replace autoPopulateDepartment logic
old_populate_logic = """
    private void autoPopulateDepartment(Bed bed) {
        if (bed.getDepartment() == null || bed.getDepartment().trim().isEmpty()) {
            String assignedDept = null;
            String cat = bed.getRoomCategory() != null ? bed.getRoomCategory().toLowerCase() : "";
            String wu = bed.getWardUnit() != null ? bed.getWardUnit().toLowerCase() : "";
            
            if (cat.contains("operation") || cat.contains("theatre") || cat.contains("ot") || cat.equals("surgical") || wu.contains("operation") || wu.contains("ot")) {
                assignedDept = "Surgical & Theatre Services";
            } else if (cat.contains("dressing") || cat.contains("wound") || wu.contains("dressing")) {
                assignedDept = "Dressing & Wound Care Services";
            } else if (cat.contains("consultant") || cat.contains("consultation") || cat.contains("opd") || cat.contains("outpatient") || wu.contains("opd")) {
                assignedDept = "Outpatient & Ambulatory Care";
            } else {
                if (bed.getDepartmentId() != null) {
                    Optional<Department> deptOpt = departmentRepository.findById(bed.getDepartmentId());
                    if (deptOpt.isPresent()) {
                        assignedDept = deptOpt.get().getName();
                    }
                }
            }
            if (assignedDept == null) assignedDept = "General Inpatient";
            bed.setDepartment(assignedDept);
        }
    }
"""

new_populate_logic = """
    private void autoPopulateDepartment(Bed bed) {
        // ALWAYS auto-populate based on database relations to ensure accuracy
        String assignedDept = null;
        
        // 1. Try to fetch strictly by bed's departmentId
        if (bed.getDepartmentId() != null) {
            Optional<Department> deptOpt = departmentRepository.findById(bed.getDepartmentId());
            if (deptOpt.isPresent()) {
                assignedDept = deptOpt.get().getName();
            }
        }
        
        // 2. Try to fetch strictly by bed's wardId
        if (assignedDept == null && bed.getWardId() != null) {
            Optional<Ward> wardOpt = wardRepository.findById(bed.getWardId());
            if (wardOpt.isPresent()) {
                Ward ward = wardOpt.get();
                if (ward.getDepartmentName() != null && !ward.getDepartmentName().trim().isEmpty()) {
                    assignedDept = ward.getDepartmentName();
                } else if (ward.getDepartmentId() != null) {
                    Optional<Department> dOpt = departmentRepository.findById(ward.getDepartmentId());
                    if (dOpt.isPresent()) {
                        assignedDept = dOpt.get().getName();
                    }
                }
            }
        }
        
        // 3. Try to fetch strictly by bed's wardUnit (name)
        if (assignedDept == null && bed.getWardUnit() != null && !bed.getWardUnit().trim().isEmpty()) {
            Optional<Ward> wardOpt = wardRepository.findByNameIgnoreCase(bed.getWardUnit().trim());
            if (wardOpt.isPresent()) {
                Ward ward = wardOpt.get();
                if (ward.getDepartmentName() != null && !ward.getDepartmentName().trim().isEmpty()) {
                    assignedDept = ward.getDepartmentName();
                } else if (ward.getDepartmentId() != null) {
                    Optional<Department> dOpt = departmentRepository.findById(ward.getDepartmentId());
                    if (dOpt.isPresent()) {
                        assignedDept = dOpt.get().getName();
                    }
                }
            }
        }
        
        // 4. Default fallback only if not found in db
        if (assignedDept == null) {
            assignedDept = "Unassigned"; 
        }
        
        bed.setDepartment(assignedDept);
    }
"""

# We can just replace by finding the start of the method
start_idx = content.find("private void autoPopulateDepartment(Bed bed) {")
if start_idx != -1:
    content = content[:start_idx] + new_populate_logic.strip() + "\n\n}"

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated BedController with strict db-relation populate logic")
