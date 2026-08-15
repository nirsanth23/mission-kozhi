package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.repository.NurseRoomAssignmentRepository;
import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.nurse.dto.NurseContextDto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.time.LocalDate;

@Service
public class NurseContextService {

    private static final java.time.ZoneId HOSPITAL_ZONE = java.time.ZoneId.of("Asia/Colombo");

    private LocalDate hospitalToday() {
        return LocalDate.now(HOSPITAL_ZONE);
    }

    private java.time.LocalTime hospitalNowTime() {
        return java.time.LocalTime.now(HOSPITAL_ZONE);
    }

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private WardRepository wardRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    @Autowired
    private com.hms.Backend.admin.repository.AdminDutyShiftAssignmentRepository dutyShiftAssignmentRepository;

    @Autowired
    private HeadNurseService headNurseService;

    private List<String> resolveWardIdentifiers(String unitName) {
        List<String> codes = new ArrayList<>();
        if (unitName == null || unitName.trim().isEmpty()) {
            return codes;
        }

        String raw = unitName.trim();
        codes.add(raw);

        String baseName = raw;
        String deptCode = null;

        if (raw.contains(" (") && raw.endsWith(")")) {
            int idx = raw.indexOf(" (");
            baseName = raw.substring(0, idx).trim();
            deptCode = raw.substring(idx + 2, raw.length() - 1).trim();
        }

        if (!baseName.isEmpty() && !codes.contains(baseName)) {
            codes.add(baseName);
        }
        if (deptCode != null && !deptCode.isEmpty() && !codes.contains(deptCode)) {
            codes.add(deptCode);
        }

        for (String candidate : new ArrayList<>(codes)) {
            Optional<Ward> wardOpt = wardRepository.findByNameIgnoreCase(candidate);
            if (wardOpt.isEmpty()) {
                wardOpt = wardRepository.findByWardCode(candidate);
            }
            if (wardOpt.isPresent()) {
                Ward w = wardOpt.get();
                if (w.getName() != null && !codes.contains(w.getName())) {
                    codes.add(w.getName());
                }
                if (w.getWardCode() != null && !codes.contains(w.getWardCode())) {
                    codes.add(w.getWardCode());
                }
            }
        }

        return codes;
    }

    public NurseContextDto getContextForNurse(String nurseId) {
        if (nurseId == null || nurseId.trim().isEmpty()) {
            throw new RuntimeException("Nurse ID is required to fetch context.");
        }



        Nurse nurse = nurseRepository.findByNurseId(nurseId)
                .orElseThrow(() -> new RuntimeException("Nurse not found for ID: " + nurseId));

        NurseContextDto dto = new NurseContextDto();
        dto.setNurseId(nurse.getNurseId());
        dto.setNurseName(nurse.getName());
        dto.setEmail(nurse.getEmail());
        dto.setRole("NURSE"); // Explicit default
        dto.setNurseType(nurse.getNurseType() != null ? nurse.getNurseType() : "Normal Nurse");
        dto.setNurseCategory(nurse.getNurseCategory());
        dto.setDepartmentId(nurse.getDepartmentId());
        dto.setDepartmentType(nurse.getDepartmentType());
        dto.setDepartmentName(nurse.getDepartmentName());
        dto.setWardNumber(nurse.getWardNumber());

        // Resolve Ward
        if (nurse.getWardNumber() != null && !nurse.getWardNumber().isEmpty()) {
            Optional<Ward> wardOpt = wardRepository.findByWardCode(nurse.getWardNumber());
            if (wardOpt.isPresent()) {
                Ward ward = wardOpt.get();
                dto.setAssignedWardId(ward.getId());
                dto.setAssignedWardCode(ward.getWardCode());
                if (ward.getDepartmentId() != null) {
                    dto.setAssignedDepartmentId(ward.getDepartmentId());
                    dto.setAssignedDepartmentName(ward.getDepartmentName());
                    dto.setAssignedDepartmentCode(ward.getDepartmentCode());
                }
            }
        }

        String category = nurse.getNurseCategory() != null ? nurse.getNurseCategory() : nurse.getNurseType();
        String assignmentType = category != null ? category : "STAFF_NURSE";
        dto.setAssignmentType(assignmentType);

        // Fetch today's duty shift assignments for this specific nurse
        List<com.hms.Backend.admin.model.AdminDutyShiftAssignment> todayAssignments = dutyShiftAssignmentRepository.findByDutyDate(hospitalToday());
        com.hms.Backend.admin.model.AdminDutyShiftAssignment currentAssignment = null;
        java.time.LocalTime now = hospitalNowTime();
        java.time.format.DateTimeFormatter TIME_FORMATTER = java.time.format.DateTimeFormatter.ofPattern("hh:mm a");

        List<String> activeShifts = new ArrayList<>();

        for (com.hms.Backend.admin.model.AdminDutyShiftAssignment a : todayAssignments) {
            if (nurseId.equals(a.getStaffId())) {
                com.hms.Backend.admin.model.AdminDutyScheduleShift shift = a.getShift();
                if (shift != null) {
                    String label = shift.getShiftLabel() + (shift.getUnit() != null ? " - " + shift.getUnit().getUnitName() : "");
                    activeShifts.add(label);

                    if (shift.getStartTime() != null && shift.getEndTime() != null) {
                        try {
                            java.time.LocalTime start = java.time.LocalTime.parse(shift.getStartTime().trim(), TIME_FORMATTER);
                            java.time.LocalTime end = java.time.LocalTime.parse(shift.getEndTime().trim(), TIME_FORMATTER);
                            boolean isActive = false;
                            
                            if (start.isAfter(end)) {
                                if (now.equals(start) || now.isAfter(start) || now.equals(end) || now.isBefore(end)) {
                                    isActive = true;
                                }
                            } else {
                                if ((now.equals(start) || now.isAfter(start)) && (now.equals(end) || now.isBefore(end))) {
                                    isActive = true;
                                }
                            }

                            if (isActive) {
                                currentAssignment = a;
                            }
                        } catch (Exception e) {}
                    }
                }
            }
        }
        
        // Fallback: If no shift is actively matching the current exact time, pick the first one for today
        if (currentAssignment == null && todayAssignments.stream().anyMatch(a -> nurseId.equals(a.getStaffId()))) {
            currentAssignment = todayAssignments.stream()
                .filter(a -> nurseId.equals(a.getStaffId()))
                .findFirst().orElse(null);
        }
        
        
        dto.setShiftAssignments(activeShifts);

        // Collect all assigned ward codes for today
        java.util.List<String> allCodes = new java.util.ArrayList<>();
        for (com.hms.Backend.admin.model.AdminDutyShiftAssignment a : todayAssignments) {
            if (nurseId.equals(a.getStaffId()) && a.getShift() != null && a.getShift().getUnit() != null) {
                String unitName = a.getShift().getUnit().getUnitName();
                List<String> resolved = resolveWardIdentifiers(unitName);
                for (String code : resolved) {
                    if (!allCodes.contains(code)) {
                        allCodes.add(code);
                    }
                }
            }
        }
        dto.setAllAssignedWardCodes(allCodes);


        if (currentAssignment != null && currentAssignment.getShift() != null) {
            com.hms.Backend.admin.model.AdminDutyScheduleShift shift = currentAssignment.getShift();
            dto.setShiftId(shift.getId());
            dto.setShiftLabel(shift.getShiftLabel());
            dto.setShiftDate(currentAssignment.getDutyDate() != null ? currentAssignment.getDutyDate().toString() : null);
            dto.setWorkType("WARD_INCHARGE"); // Adjust based on requirement or keep default
            
            if (shift.getUnit() != null) {
                String unitName = shift.getUnit().getUnitName(); // "CardiologyTest-DEP-002-B (DEP-002)"
                dto.setTargetName(unitName);
                
                List<String> resolved = resolveWardIdentifiers(unitName);
                String wardCode = resolved.size() > 1 ? resolved.get(1) : (resolved.size() > 0 ? resolved.get(0) : unitName);
                
                dto.setAssignedWardCode(wardCode);
                dto.setWardCode(wardCode);

                Optional<Ward> targetWardOpt = wardRepository.findByNameIgnoreCase(wardCode);
                if (targetWardOpt.isEmpty()) {
                    targetWardOpt = wardRepository.findByWardCode(wardCode);
                }
                if (targetWardOpt.isPresent()) {
                    Ward targetWard = targetWardOpt.get();
                    dto.setTargetId(targetWard.getId());
                    dto.setTargetType("WARD");
                    dto.setClinicalAreaType(targetWard.getClinicalAreaType());
                    
                    if (targetWard.getDepartmentId() != null) {
                        dto.setAssignedDepartmentId(targetWard.getDepartmentId());
                        dto.setAssignedDepartmentName(targetWard.getDepartmentName());
                        dto.setAssignedDepartmentCode(targetWard.getDepartmentCode());
                    }
                }
            }
        }

        // Final Assignment Type Calculation
        if ("HEAD_NURSE".equalsIgnoreCase(category)) {
            assignmentType = "HEAD_NURSE";
            dto.setPermissions(Arrays.asList("GLOBAL_NURSING_OVERVIEW", "NURSE_COVERAGE", "CLINICAL_AREA_COVERAGE", "SHIFT_COVERAGE", "NOTIFICATIONS", "SETTINGS"));
        } else if ("STAFF_NURSE".equalsIgnoreCase(category)) {
            if (dto.getIsIncharge() && "INPATIENT_WARD".equals(dto.getClinicalAreaType())) {
                assignmentType = "WARD_INCHARGE_NURSE";
                dto.setPermissions(Arrays.asList("WARD_OVERVIEW", "WARD_PATIENTS", "WARD_ROOMS", "WARD_NURSE_COVERAGE", "VITALS", "DAILY_NOTES", "TRANSFER_COORDINATION", "DISCHARGE_COORDINATION", "NOTIFICATIONS", "SETTINGS"));
            } else {
                assignmentType = "STAFF_NURSE";
                dto.setPermissions(Arrays.asList("ASSIGNED_WARD", "WARD_PATIENTS", "VITALS", "DAILY_NOTES", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
            }
        } else if ("ICU_NURSE".equalsIgnoreCase(category)) {
            if (dto.getIsIncharge()) {
                assignmentType = "ICU_INCHARGE_NURSE";
                dto.setPermissions(Arrays.asList("ICU_UNIT", "ICU_PATIENTS", "CRITICAL_VITALS", "ICU_ALERTS", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
            } else {
                assignmentType = "ICU_NURSE";
                dto.setPermissions(Arrays.asList("ICU_UNIT", "ICU_PATIENTS", "CRITICAL_VITALS", "ICU_ALERTS", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
            }
        } else if ("OT_NURSE".equalsIgnoreCase(category)) {
            assignmentType = "OT_NURSE";
            dto.setPermissions(Arrays.asList("OT_ROOM", "OT_SCHEDULE", "SURGERY_CASES", "OT_TASKS", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
        } else if ("DRESSING_NURSE".equalsIgnoreCase(category)) {
            assignmentType = "DRESSING_NURSE";
            dto.setPermissions(Arrays.asList("DRESSING_ROOM", "DRESSING_TASKS", "WOUND_NOTES", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
        } else if ("OUTPATIENT_NURSE".equalsIgnoreCase(category)) {
            assignmentType = "OUTPATIENT_NURSE";
            dto.setPermissions(Arrays.asList("OPD_ROOM", "OPD_QUEUE", "PRE_CONSULTATION", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
        } else {
            // Safe fallback
            assignmentType = "STAFF_NURSE";
            dto.setPermissions(Arrays.asList("ASSIGNED_WARD", "WARD_PATIENTS", "VITALS", "DAILY_NOTES", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
        }

        dto.setAssignmentType(assignmentType);
        dto.setFeatures(dto.getPermissions());

        return dto;
    }
}
