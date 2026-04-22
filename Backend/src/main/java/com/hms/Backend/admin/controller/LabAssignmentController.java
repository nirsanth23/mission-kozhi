package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.LabAssignmentDto;
import com.hms.Backend.admin.service.LabAssignmentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/lab-assignment")
@RequiredArgsConstructor
@Slf4j
public class LabAssignmentController {

    private final LabAssignmentService labAssignmentService;

    // ───── GET ASSIGNMENTS BY DATE ────────────────────────────────────
    @GetMapping("/by-date")
    public ResponseEntity<List<LabAssignmentDto>> getAssignmentsByDate(
            @RequestParam LocalDate date) {
        log.info("Fetching lab assignments for date: {}", date);
        return ResponseEntity.ok(labAssignmentService.getAssignmentsByDate(date));
    }

    // ───── GET ASSIGNMENTS FOR SPECIFIC STAFF ─────────────────────────
    @GetMapping("/staff/{staffId}")
    public ResponseEntity<List<LabAssignmentDto>> getAssignmentsForStaff(
            @PathVariable String staffId,
            @RequestParam LocalDate date) {
        log.info("Fetching lab assignments for staff: {} on date: {}", staffId, date);
        return ResponseEntity.ok(labAssignmentService.getTodayAssignments(staffId));
    }

    // ───── GET DATE RANGE ASSIGNMENTS ────────────────────────────────
    @GetMapping("/staff/{staffId}/range")
    public ResponseEntity<List<LabAssignmentDto>> getAssignmentsByDateRange(
            @PathVariable String staffId,
            @RequestParam LocalDate startDate,
            @RequestParam LocalDate endDate) {
        log.info("Fetching lab assignments for staff: {} from {} to {}", staffId, startDate, endDate);
        return ResponseEntity.ok(labAssignmentService.getAssignmentsByDateRange(staffId, startDate, endDate));
    }

    // ───── GET ASSIGNMENTS FOR LAB ────────────────────────────────────
    @GetMapping("/lab/{labId}")
    public ResponseEntity<List<LabAssignmentDto>> getAssignmentsForLab(
            @PathVariable Long labId,
            @RequestParam LocalDate date) {
        log.info("Fetching lab assignments for lab: {} on date: {}", labId, date);
        return ResponseEntity.ok(labAssignmentService.getAssignmentsForLab(labId, date));
    }

    // ───── CREATE ASSIGNMENT ──────────────────────────────────────────
    @PostMapping
    public ResponseEntity<LabAssignmentDto> createAssignment(
            @RequestBody LabAssignmentDto dto) {
        log.info("Creating lab assignment for staff: {} on date: {}", dto.getStaffId(), dto.getAssignmentDate());
        LabAssignmentDto created = labAssignmentService.createAssignment(dto);
        return ResponseEntity.ok(created);
    }

    // ───── UPDATE ASSIGNMENT ──────────────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<LabAssignmentDto> updateAssignment(
            @PathVariable Long id,
            @RequestBody LabAssignmentDto dto) {
        log.info("Updating lab assignment: {}", id);
        try {
            LabAssignmentDto updated = labAssignmentService.updateAssignment(id, dto);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            log.error("Error updating assignment: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    // ───── DELETE ASSIGNMENT ──────────────────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAssignment(@PathVariable Long id) {
        log.info("Deleting lab assignment: {}", id);
        try {
            labAssignmentService.deleteAssignment(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.error("Error deleting assignment: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }
}
