import sys

file_path = 'Backend/src/main/java/com/hms/Backend/admin/controller/BedController.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Add DepartmentRepository injection
content = content.replace("import java.util.List;", "import java.util.List;\nimport com.hms.Backend.admin.repository.DepartmentRepository;\nimport com.hms.Backend.admin.model.Department;\nimport java.util.Optional;")

content = content.replace(
    "private final com.hms.Backend.admin.service.WardService wardService;",
    "private final com.hms.Backend.admin.service.WardService wardService;\n    private final DepartmentRepository departmentRepository;"
)

content = content.replace(
    "public BedController(BedRepository bedRepository, com.hms.Backend.admin.service.WardService wardService) {",
    "public BedController(BedRepository bedRepository, com.hms.Backend.admin.service.WardService wardService, DepartmentRepository departmentRepository) {"
)

content = content.replace(
    "this.wardService = wardService;",
    "this.wardService = wardService;\n        this.departmentRepository = departmentRepository;"
)

# Add populate logic method
populate_logic = """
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

content = content.replace(
    "public Bed createBed(@RequestBody Bed bed) {\n        return bedRepository.save(bed);\n    }",
    "public Bed createBed(@RequestBody Bed bed) {\n        autoPopulateDepartment(bed);\n        return bedRepository.save(bed);\n    }"
)

# Fix put updating the department explicitly too
content = content.replace(
    "bed.setWardUnit(bedDetails.getWardUnit());",
    "bed.setWardUnit(bedDetails.getWardUnit());\n                    bed.setRoomCategory(bedDetails.getRoomCategory());\n                    bed.setDepartmentId(bedDetails.getDepartmentId());\n                    bed.setDepartment(bedDetails.getDepartment());\n                    autoPopulateDepartment(bed);"
)

# Inject populate logic method before closing bracket
content = content[:content.rfind("}")] + populate_logic + "\n}"

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated BedController with auto-population logic")
