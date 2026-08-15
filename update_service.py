import sys

file_path = 'Backend/src/main/java/com/hms/Backend/nurse/service/NurseScheduleService.java'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

replacement = """package com.hms.Backend.nurse.service;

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

    private NurseRoomAssignment mapDutyToNurseAssignment(AdminDutyShiftAssignment duty) {
        NurseRoomAssignment mapped = new NurseRoomAssignment();
        mapped.setId(duty.getId());
        mapped.setNurseId(duty.getStaffId());
        mapped.setAssignmentDate(duty.getDutyDate());
        mapped.setStartDate(duty.getDutyDate());
        mapped.setEndDate(duty.getDutyDate());
        mapped.setAssignmentCategory("Inpatient");
        mapped.setStatus("Assigned");
        mapped.setCreatedAt(duty.getCreatedAt() != null ? duty.getCreatedAt() : LocalDateTime.now());
        mapped.setUpdatedAt(duty.getUpdatedAt() != null ? duty.getUpdatedAt() : LocalDateTime.now());
        
        if (duty.getShift() != null) {
            mapped.setShiftId(duty.getShift().getId());
            mapped.setShiftLabel(duty.getShift().getShiftLabel());
            if (duty.getShift().getUnit() != null) {
                String unitName = duty.getShift().getUnit().getUnitName();
                String wardCode = unitName;
                if (wardCode != null && wardCode.contains(" ")) {
                    wardCode = wardCode.substring(0, wardCode.indexOf(" "));
                }
                mapped.setWardUnit(wardCode);
                mapped.setRoomNumber(wardCode); // Optional, fallback to wardCode
            }
        }
        return mapped;
    }

    private List<NurseRoomAssignment> getMappedDutyAssignments(String nurseId, LocalDate date, String range) {
        List<AdminDutyShiftAssignment> assignments = new ArrayList<>();
        if ("TODAY".equals(range)) {
            assignments = dutyShiftAssignmentRepository.findByStaffIdAndDutyDate(nurseId, date);
        } else if ("PAST".equals(range)) {
            assignments = dutyShiftAssignmentRepository.findByStaffIdAndDutyDateBefore(nurseId, date);
        } else if ("FUTURE".equals(range)) {
            assignments = dutyShiftAssignmentRepository.findByStaffIdAndDutyDateAfter(nurseId, date);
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
"""

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(replacement)
print("Updated NurseScheduleService")
