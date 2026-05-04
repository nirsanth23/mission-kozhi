package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.OutpatientRoomAssignment;
import com.hms.Backend.admin.repository.OutpatientRoomAssignmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/admin/outpatient-room-assignments")
public class OutpatientRoomAssignmentController {

    @Autowired
    private OutpatientRoomAssignmentRepository repository;

    @GetMapping
    public List<OutpatientRoomAssignment> getAll() {
        return repository.findAll();
    }

    @PostMapping
    public OutpatientRoomAssignment create(@RequestBody OutpatientRoomAssignment assignment) {
        return repository.save(assignment);
    }

    @GetMapping("/nurse/{nurseId}")
    public List<OutpatientRoomAssignment> getByNurse(@PathVariable String nurseId, @RequestParam(required = false) String date) {
        if (nurseId == null || nurseId.trim().isEmpty() || "undefined".equals(nurseId)) {
            return new ArrayList<>();
        }
        if (date != null && !date.isEmpty()) {
            return repository.findByNurseIdAndAssignmentDate(nurseId, LocalDate.parse(date));
        }
        return repository.findByNurseIdAndStatusOrderByAssignmentDateDesc(nurseId, "Active");
    }
    
    // Robustness for empty nurseId
    @GetMapping("/nurse/")
    public List<OutpatientRoomAssignment> getByNurseEmpty() {
        return new ArrayList<>();
    }
}
