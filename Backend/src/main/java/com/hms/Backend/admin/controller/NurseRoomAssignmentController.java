package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.admin.repository.NurseRoomAssignmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/nurse-room-assignments")
public class NurseRoomAssignmentController {

    @Autowired
    private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    @GetMapping
    public List<NurseRoomAssignment> getAllAssignments(@RequestParam(required = false) String date) {
        if (date != null && !date.isEmpty()) {
            return nurseRoomAssignmentRepository.findActiveAssignmentsOnDate(LocalDate.parse(date));
        }
        return nurseRoomAssignmentRepository.findAll();
    }

    @PostMapping
    public NurseRoomAssignment createAssignment(@RequestBody NurseRoomAssignment assignment) {
        return nurseRoomAssignmentRepository.save(assignment);
    }

    @GetMapping("/nurse/{nurseId}")
    public List<NurseRoomAssignment> getAssignmentsByNurse(@PathVariable String nurseId, @RequestParam(required = false) String date) {
        if (nurseId == null || nurseId.trim().isEmpty() || "undefined".equals(nurseId)) {
            return new java.util.ArrayList<>();
        }
        
        List<NurseRoomAssignment> all;
        if (date != null && !date.isEmpty()) {
            all = nurseRoomAssignmentRepository.findByNurseIdOnDate(nurseId, LocalDate.parse(date));
        } else {
            all = nurseRoomAssignmentRepository.findByNurseIdAndStatusOrderByStartDateDesc(nurseId, "Active");
        }

        // FILTER TO SHOW ONLY UNIQUE ROOM + SHIFT COMBINATIONS (Remove duplicates from DB)
        java.util.Map<String, NurseRoomAssignment> uniqueMap = new java.util.LinkedHashMap<>();
        for (NurseRoomAssignment nra : all) {
            String key = nra.getRoomNumber() + "|" + nra.getShiftLabel();
            // Keep the one with the highest ID (latest)
            if (!uniqueMap.containsKey(key) || nra.getId() > uniqueMap.get(key).getId()) {
                uniqueMap.put(key, nra);
            }
        }
        
        return new java.util.ArrayList<>(uniqueMap.values());
    }

    @GetMapping("/nurse/")
    public List<NurseRoomAssignment> getAssignmentsByNurseEmpty() {
        return new java.util.ArrayList<>();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAssignment(@PathVariable Long id) {
        return nurseRoomAssignmentRepository.findById(id)
                .map(assignment -> {
                    nurseRoomAssignmentRepository.delete(assignment);
                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
