file_path = "Backend/src/main/java/com/hms/Backend/nurse/service/NursePatientService.java"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

target = """        // STAFF_NURSE, WARD_INCHARGE_NURSE, ICU_NURSE
        java.time.LocalDate today = java.time.LocalDate.now();
        List<com.hms.Backend.admin.model.NurseRoomAssignment> assignments = nurseRoomAssignmentRepository.findByNurseIdOnDate(nurseId, today);
        
        if (assignments.isEmpty()) {
            return java.util.Collections.emptyList();
        }
        
        // Extract wards/units instead of just exact rooms/beds
        List<String> assignedWards = assignments.stream()
                .map(com.hms.Backend.admin.model.NurseRoomAssignment::getWardUnit)
                .filter(java.util.Objects::nonNull)
                .distinct()
                .collect(Collectors.toList());
                
        List<Inpatient> inpatients = inpatientRepository.findByStatusNot(AppConstants.STATUS_DISCHARGED).stream()
                .filter(i -> assignedWards.contains(i.getWard()))
                .collect(Collectors.toList());
                
        return mapToDtoList(inpatients);"""

replacement = """        // STAFF_NURSE, WARD_INCHARGE_NURSE, ICU_NURSE
        return getPatientsForNurse(nurseId);"""

if target in content:
    content = content.replace(target, replacement)
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Successfully replaced content")
else:
    print("Target block not found. Trying flexible regex replacement.")
    import re
    pattern = r'// STAFF_NURSE, WARD_INCHARGE_NURSE, ICU_NURSE.*?return mapToDtoList\(inpatients\);'
    if re.search(pattern, content, re.DOTALL):
        content = re.sub(pattern, replacement, content, flags=re.DOTALL)
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(content)
        print("Successfully replaced content using regex")
    else:
        print("Still not found!")

