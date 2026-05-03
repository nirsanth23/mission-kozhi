package com.hms.Backend.nurse.controller;

import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.admin.model.OutpatientRoomAssignment;
import com.hms.Backend.admin.repository.NurseRoomAssignmentRepository;
import com.hms.Backend.admin.repository.OutpatientRoomAssignmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/nurse/schedule")
public class NursePersonalScheduleController {

    @Autowired
    private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    @Autowired
    private OutpatientRoomAssignmentRepository outpatientRoomAssignmentRepository;

    @GetMapping("/today")
    public Map<String, Object> getTodaySchedule(@RequestParam String nurseId) {
        LocalDate today = LocalDate.now();
        Map<String, Object> schedule = new HashMap<>();
        
        List<NurseRoomAssignment> inpatientRaw = nurseRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);
        
        // DEDUPLICATE: Only show unique Room + Shift combinations
        java.util.Map<String, NurseRoomAssignment> uniqueInpatient = new java.util.LinkedHashMap<>();
        for (NurseRoomAssignment nra : inpatientRaw) {
            String key = (nra.getRoomNumber() != null ? nra.getRoomNumber() : "N/A") + "|" + 
                         (nra.getShiftLabel() != null ? nra.getShiftLabel() : "N/A");
            if (!uniqueInpatient.containsKey(key) || nra.getId() > uniqueInpatient.get(key).getId()) {
                uniqueInpatient.put(key, nra);
            }
        }
        List<NurseRoomAssignment> inpatient = new java.util.ArrayList<>(uniqueInpatient.values());
        
        List<OutpatientRoomAssignment> outpatient = outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);
        
        schedule.put("inpatient", inpatient);
        schedule.put("outpatient", outpatient);
        schedule.put("date", today.toString());
        schedule.put("hasAssignment", !inpatient.isEmpty() || !outpatient.isEmpty());
        
        return schedule;
    }

    @GetMapping("/past")
    public Map<String, Object> getPastSchedule(@RequestParam String nurseId) {
        LocalDate today = LocalDate.now();
        Map<String, Object> schedule = new HashMap<>();
        
        schedule.put("inpatient", nurseRoomAssignmentRepository.findByNurseIdAndAssignmentDateBefore(nurseId, today));
        schedule.put("outpatient", outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDateBefore(nurseId, today));
        
        return schedule;
    }

    @GetMapping("/future")
    public Map<String, Object> getFutureSchedule(@RequestParam String nurseId) {
        LocalDate today = LocalDate.now();
        Map<String, Object> schedule = new HashMap<>();
        
        schedule.put("inpatient", nurseRoomAssignmentRepository.findByNurseIdAndAssignmentDateAfter(nurseId, today));
        schedule.put("outpatient", outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDateAfter(nurseId, today));
        
        return schedule;
    }
}
