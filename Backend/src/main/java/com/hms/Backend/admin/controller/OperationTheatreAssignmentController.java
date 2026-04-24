package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.OperationTheatreAssignmentDto;
import com.hms.Backend.admin.service.OperationTheatreAssignmentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/operation-theatre-assignment")
@RequiredArgsConstructor
@Slf4j
public class OperationTheatreAssignmentController {

    private final OperationTheatreAssignmentService operationTheatreAssignmentService;

    // ───── GET ASSIGNMENTS BY DATE ────────────────────────────────────
    @GetMapping("/by-date")
    public ResponseEntity<List<OperationTheatreAssignmentDto>> getAssignmentsByDate(
            @RequestParam LocalDate date) {
        log.info("Fetching operation theatre assignments for date: {}", date);
        return ResponseEntity.ok(operationTheatreAssignmentService.getAssignmentsByDate(date));
    }

    // ───── GET ASSIGNMENTS FOR SPECIFIC STAFF ─────────────────────────
    @GetMapping("/staff/{staffId}")
    public ResponseEntity<List<OperationTheatreAssignmentDto>> getAssignmentsForStaff(
            @PathVariable String staffId,
            @RequestParam LocalDate date) {
        log.info("Fetching operation theatre assignments for staff: {} on date: {}", staffId, date);
        return ResponseEntity.ok(operationTheatreAssignmentService.getTodayAssignments(staffId));
    }

    // ───── GET DATE RANGE ASSIGNMENTS ────────────────────────────────
    @GetMapping("/staff/{staffId}/range")
    public ResponseEntity<List<OperationTheatreAssignmentDto>> getAssignmentsByDateRange(
            @PathVariable String staffId,
            @RequestParam LocalDate startDate,
            @RequestParam LocalDate endDate) {
        log.info("Fetching OT assignments for staff: {} from {} to {}", staffId, startDate, endDate);
        return ResponseEntity.ok(operationTheatreAssignmentService.getAssignmentsByDateRange(staffId, startDate, endDate));
    }

    // ───── GET ASSIGNMENTS FOR OT ──────────────────────────────────────
    @GetMapping("/ot/{otId}")
    public ResponseEntity<List<OperationTheatreAssignmentDto>> getAssignmentsForOT(
            @PathVariable Long otId,
            @RequestParam LocalDate date) {
        log.info("Fetching OT assignments for theatre: {} on date: {}", otId, date);
        return ResponseEntity.ok(operationTheatreAssignmentService.getAssignmentsForOT(otId, date));
    }

    // ───── CREATE ASSIGNMENT ──────────────────────────────────────────
    @PostMapping
    public ResponseEntity<OperationTheatreAssignmentDto> createAssignment(
            @RequestBody OperationTheatreAssignmentDto dto) {
        log.info("Creating OT assignment for staff: {} on date: {}", dto.getStaffId(), dto.getAssignmentDate());
        OperationTheatreAssignmentDto created = operationTheatreAssignmentService.createAssignment(dto);
        return ResponseEntity.ok(created);
    }

    // ───── UPDATE ASSIGNMENT ──────────────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<OperationTheatreAssignmentDto> updateAssignment(
            @PathVariable Long id,
            @RequestBody OperationTheatreAssignmentDto dto) {
        log.info("Updating OT assignment: {}", id);
        try {
            OperationTheatreAssignmentDto updated = operationTheatreAssignmentService.updateAssignment(id, dto);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            log.error("Error updating assignment: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    // ───── DELETE ASSIGNMENT ──────────────────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAssignment(@PathVariable Long id) {
        log.info("Deleting OT assignment: {}", id);
        try {
            operationTheatreAssignmentService.deleteAssignment(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.error("Error deleting assignment: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }
}
