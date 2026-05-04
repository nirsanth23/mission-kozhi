package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.admin.model.OutpatientRoomAssignment;
import com.hms.Backend.admin.repository.NurseRoomAssignmentRepository;
import com.hms.Backend.admin.repository.OutpatientRoomAssignmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;

@Service
public class NurseScheduleService {

    @Autowired
    private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    @Autowired
    private OutpatientRoomAssignmentRepository outpatientRoomAssignmentRepository;

    /**
     * Fetches today's schedule for a nurse and deduplicates inpatient assignments
     * by unique Room + Shift combination.
     */
    public Map<String, Object> getTodaySchedule(String nurseId) {
        LocalDate today = LocalDate.now();
        Map<String, Object> schedule = new HashMap<>();
        
        List<NurseRoomAssignment> inpatientRaw = nurseRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);
        
        // Deduplicate assignments to avoid UI clutter (showing same room/shift multiple times)
        Map<String, NurseRoomAssignment> uniqueInpatient = new LinkedHashMap<>();
        for (NurseRoomAssignment nra : inpatientRaw) {
            String room = nra.getRoomNumber() != null ? nra.getRoomNumber() : "N/A";
            String shift = nra.getShiftLabel() != null ? nra.getShiftLabel() : "N/A";
            String key = room + "|" + shift;
            
            // Keep the latest assignment record if duplicates exist
            if (!uniqueInpatient.containsKey(key) || nra.getId() > uniqueInpatient.get(key).getId()) {
                uniqueInpatient.put(key, nra);
            }
        }
        
        List<OutpatientRoomAssignment> outpatient = outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);
        
        schedule.put("inpatient", new ArrayList<>(uniqueInpatient.values()));
        schedule.put("outpatient", outpatient);
        schedule.put("date", today.toString());
        schedule.put("hasAssignment", !uniqueInpatient.isEmpty() || !outpatient.isEmpty());
        
        return schedule;
    }

    public Map<String, Object> getPastSchedule(String nurseId) {
        LocalDate today = LocalDate.now();
        Map<String, Object> schedule = new HashMap<>();
        schedule.put("inpatient", nurseRoomAssignmentRepository.findByNurseIdAndAssignmentDateBefore(nurseId, today));
        schedule.put("outpatient", outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDateBefore(nurseId, today));
        return schedule;
    }

    public Map<String, Object> getFutureSchedule(String nurseId) {
        LocalDate today = LocalDate.now();
        Map<String, Object> schedule = new HashMap<>();
        schedule.put("inpatient", nurseRoomAssignmentRepository.findByNurseIdAndAssignmentDateAfter(nurseId, today));
        schedule.put("outpatient", outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDateAfter(nurseId, today));
        return schedule;
    }
}
