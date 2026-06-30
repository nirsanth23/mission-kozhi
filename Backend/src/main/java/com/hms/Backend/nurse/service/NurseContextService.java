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

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private WardRepository wardRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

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

        // Fetch today's shift assignments
        List<NurseRoomAssignment> assignments = nurseRoomAssignmentRepository.findActiveAssignmentsOnDate(LocalDate.now());
        List<String> activeShifts = new ArrayList<>();
        boolean isOt = false;
        boolean isDressing = false;
        boolean isOutpatient = false;

        for (NurseRoomAssignment a : assignments) {
            if (nurseId.equals(a.getNurseId())) {
                activeShifts.add(a.getShiftLabel() + " - " + a.getRoomNumber());
                if (a.getRoomNumber() != null) {
                    String room = a.getRoomNumber().toUpperCase();
                    if (room.contains("OT") || room.contains("OPERATING")) isOt = true;
                    if (room.contains("DRESSING")) isDressing = true;
                    if (room.contains("OPD") || room.contains("OUTPATIENT")) isOutpatient = true;
                }
            }
        }
        dto.setShiftAssignments(activeShifts);

        // Derive Assignment Type safely
        String category = nurse.getNurseCategory() != null ? nurse.getNurseCategory() : nurse.getNurseType();
        if ("HEAD_NURSE".equalsIgnoreCase(category) || "Head Nurse".equalsIgnoreCase(category)) {
            dto.setAssignmentType("HEAD_NURSE");
            dto.setPermissions(Arrays.asList("WARD_OVERVIEW", "WARD_COVERAGE", "VIEW_WARD_NURSES", "NOTES", "NOTIFICATIONS", "SETTINGS"));
        } else if ("STAFF_NURSE".equalsIgnoreCase(category) || "ICU_NURSE".equalsIgnoreCase(category) || "WARD_NURSE".equalsIgnoreCase(category) || (nurse.getWardNumber() != null && !nurse.getWardNumber().isEmpty())) {
            dto.setAssignmentType("WARD_NURSE");
            dto.setPermissions(Arrays.asList("WARD_PATIENTS", "WARD_ROOMS", "VITALS", "DAILY_NOTES", "TRANSFERS", "DISCHARGE", "NOTIFICATIONS", "SETTINGS"));
        } else if ("OT_NURSE".equalsIgnoreCase(category) || isOt) {
            dto.setAssignmentType("OT_NURSE");
            dto.setPermissions(Arrays.asList("OT_SCHEDULE", "OT_TASKS", "NOTIFICATIONS", "SETTINGS"));
        } else if ("DRESSING_NURSE".equalsIgnoreCase(category) || isDressing) {
            dto.setAssignmentType("DRESSING_NURSE");
            dto.setPermissions(Arrays.asList("DRESSING_TASKS", "DRESSING_NOTES", "NOTIFICATIONS", "SETTINGS"));
        } else if ("OUTPATIENT_NURSE".equalsIgnoreCase(category) || isOutpatient) {
            dto.setAssignmentType("OUTPATIENT_ASSISTANT_NURSE");
            dto.setPermissions(Arrays.asList("OUTPATIENT_CONSULTATION", "PATIENT_BASIC_INFO", "NOTIFICATIONS", "SETTINGS"));
        } else {
            dto.setAssignmentType("GENERAL_NURSE");
            dto.setPermissions(Arrays.asList("DASHBOARD", "NOTIFICATIONS", "SETTINGS"));
        }

        // Just copy permissions to features for UI parity
        dto.setFeatures(dto.getPermissions());

        return dto;
    }
}
