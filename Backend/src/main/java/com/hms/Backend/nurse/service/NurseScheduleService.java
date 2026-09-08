package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.AdminDutyShiftAssignment;
import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.admin.model.OutpatientRoomAssignment;
import com.hms.Backend.admin.repository.AdminDutyShiftAssignmentRepository;
import com.hms.Backend.admin.repository.NurseRoomAssignmentRepository;
import com.hms.Backend.admin.repository.OutpatientRoomAssignmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class NurseScheduleService {

    @Autowired
    private AdminDutyShiftAssignmentRepository dutyShiftAssignmentRepository;

    @Autowired
    private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    @Autowired
    private OutpatientRoomAssignmentRepository outpatientRoomAssignmentRepository;

    @Autowired
    private com.hms.Backend.login.repository.UserRepository userRepository;

    @Autowired
    private com.hms.Backend.admin.repository.NurseRepository nurseRepository;

    private String resolveNurseRole(String nurseId) {
        if (nurseId == null || nurseId.isBlank()) return "";
        java.util.Optional<com.hms.Backend.admin.model.Nurse> nurseOpt = nurseRepository.findByNurseId(nurseId);
        if (nurseOpt.isPresent()) {
            String cat = nurseOpt.get().getNurseCategory();
            if (cat != null && !cat.isBlank()) return cat;
            String type = nurseOpt.get().getNurseType();
            if (type != null && !type.isBlank()) return type;
        }
        java.util.Optional<com.hms.Backend.login.model.User> userOpt = userRepository.findByUsername(nurseId);
        if (userOpt.isPresent()) {
            return userOpt.get().getRole();
        }
        return "";
    }

    private NurseRoomAssignment mapDutyToNurseAssignment(AdminDutyShiftAssignment duty) {
        NurseRoomAssignment mapped = new NurseRoomAssignment();
        mapped.setId(duty.getId());
        mapped.setNurseId(duty.getStaffId());
        mapped.setAssignmentDate(duty.getDutyDate());
        mapped.setStartDate(duty.getDutyDate());
        mapped.setEndDate(duty.getDutyDate());
        
        String role = resolveNurseRole(duty.getStaffId());
        String category = "INPATIENT";
        if (role != null && (role.contains("OUTPATIENT") || role.contains("DRESSING"))) {
            category = "OPD";
        } else if ("HEAD_NURSE".equalsIgnoreCase(role) || "Head Nurse".equalsIgnoreCase(role)) {
            category = "ADMINISTRATION";
        }
        
        mapped.setAssignmentCategory(category);
        mapped.setStatus("Assigned");
        mapped.setCreatedAt(duty.getCreatedAt() != null ? duty.getCreatedAt() : LocalDateTime.now());
        mapped.setUpdatedAt(duty.getUpdatedAt() != null ? duty.getUpdatedAt() : LocalDateTime.now());
        
        if (duty.getShift() != null) {
            mapped.setShiftId(duty.getShift().getId());
            mapped.setShiftLabel(duty.getShift().getShiftLabel());
            if (duty.getShift().getUnit() != null) {
                String unitName = duty.getShift().getUnit().getUnitName();
                String wardCode = unitName;
                if (wardCode != null && wardCode.contains(" (") && wardCode.endsWith(")")) {
                    wardCode = wardCode.substring(0, wardCode.indexOf(" (")).trim();
                }
                if ("HEAD_NURSE".equalsIgnoreCase(role) || "Head Nurse".equalsIgnoreCase(role)) {
                    mapped.setWardUnit("Nursing Administration");
                    mapped.setRoomNumber("");
                    mapped.setWorkType("Hospital Supervision");
                } else {
                    mapped.setWardUnit(wardCode);
                    mapped.setRoomNumber(wardCode);
                }
            }
        }
        return mapped;
    }

    private List<NurseRoomAssignment> getMappedDutyAssignments(String nurseId, LocalDate date, String range) {
        String role = resolveNurseRole(nurseId);

        List<AdminDutyShiftAssignment> assignments = new ArrayList<>();
        
        if ("HEAD_NURSE".equalsIgnoreCase(role) || "Head Nurse".equalsIgnoreCase(role)) {
            LocalDate monthStart = date.withDayOfMonth(1);
            LocalDate proxyDate = date.getDayOfMonth() <= 15 ? monthStart : monthStart.plusDays(1);
            
            if ("TODAY".equals(range)) {
                List<AdminDutyShiftAssignment> dbAssignments = dutyShiftAssignmentRepository.findByStaffIdAndDutyDate(nurseId, proxyDate);
                for (AdminDutyShiftAssignment a : dbAssignments) {
                    AdminDutyShiftAssignment mapped = new AdminDutyShiftAssignment();
                    mapped.setId(a.getId());
                    mapped.setShift(a.getShift());
                    mapped.setStaffId(a.getStaffId());
                    mapped.setDutyDate(date);
                    assignments.add(mapped);
                }
            } else if ("PAST".equals(range)) {
                assignments = dutyShiftAssignmentRepository.findByStaffIdAndDutyDateBefore(nurseId, proxyDate);
            } else if ("FUTURE".equals(range)) {
                assignments = dutyShiftAssignmentRepository.findByStaffIdAndDutyDateAfter(nurseId, proxyDate);
            }
        } else {
            if ("TODAY".equals(range)) {
                assignments = dutyShiftAssignmentRepository.findByStaffIdAndDutyDate(nurseId, date);
            } else if ("PAST".equals(range)) {
                assignments = dutyShiftAssignmentRepository.findByStaffIdAndDutyDateBefore(nurseId, date);
            } else if ("FUTURE".equals(range)) {
                assignments = dutyShiftAssignmentRepository.findByStaffIdAndDutyDateAfter(nurseId, date);
            }
        }

        List<NurseRoomAssignment> mappedList = new ArrayList<>();
        for (AdminDutyShiftAssignment a : assignments) {
            mappedList.add(mapDutyToNurseAssignment(a));
        }
        return mappedList;
    }

    public Map<String, Object> getTodaySchedule(String nurseId) {
        LocalDate today = LocalDate.now();
        Map<String, Object> schedule = new HashMap<>();
        
        List<NurseRoomAssignment> inpatient = getMappedDutyAssignments(nurseId, today, "TODAY");
        List<OutpatientRoomAssignment> outpatient = outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);
        
        schedule.put("inpatient", inpatient);
        schedule.put("outpatient", outpatient);
        schedule.put("date", today.toString());
        schedule.put("hasAssignment", !inpatient.isEmpty() || !outpatient.isEmpty());
        
        return schedule;
    }

    public Map<String, Object> getPastSchedule(String nurseId) {
        LocalDate today = LocalDate.now();
        Map<String, Object> schedule = new HashMap<>();
        schedule.put("inpatient", getMappedDutyAssignments(nurseId, today, "PAST"));
        schedule.put("outpatient", outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDateBefore(nurseId, today));
        return schedule;
    }

    public Map<String, Object> getFutureSchedule(String nurseId) {
        LocalDate today = LocalDate.now();
        Map<String, Object> schedule = new HashMap<>();
        schedule.put("inpatient", getMappedDutyAssignments(nurseId, today, "FUTURE"));
        schedule.put("outpatient", outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDateAfter(nurseId, today));
        return schedule;
    }
}
