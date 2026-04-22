package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.NurseRoomAssignmentDto;
import com.hms.Backend.admin.service.NurseRoomAssignmentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/nurse-room-assignment")
@RequiredArgsConstructor
@Slf4j
public class NurseRoomAssignmentController {

    private final NurseRoomAssignmentService nurseRoomAssignmentService;

    // ───── GET ASSIGNMENTS BY DATE ────────────────────────────────────
    @GetMapping("/by-date")
    public ResponseEntity<List<NurseRoomAssignmentDto>> getAssignmentsByDate(
            @RequestParam LocalDate date) {
        log.info("Fetching nurse room assignments for date: {}", date);
        return ResponseEntity.ok(nurseRoomAssignmentService.getAssignmentsByDate(date));
    }

    // ───── GET ASSIGNMENTS FOR SPECIFIC NURSE ─────────────────────────
    @GetMapping("/nurse/{nurseId}")
    public ResponseEntity<List<NurseRoomAssignmentDto>> getAssignmentsForNurse(
            @PathVariable String nurseId,
            @RequestParam LocalDate date) {
        log.info("Fetching assignments for nurse: {} on date: {}", nurseId, date);
        return ResponseEntity.ok(nurseRoomAssignmentService.getRoomAssignmentsForNurseOnDate(nurseId, date));
    }

    // ───── GET DATE RANGE ASSIGNMENTS ────────────────────────────────
    @GetMapping("/nurse/{nurseId}/range")
    public ResponseEntity<List<NurseRoomAssignmentDto>> getAssignmentsByDateRange(
            @PathVariable String nurseId,
            @RequestParam LocalDate startDate,
            @RequestParam LocalDate endDate) {
        log.info("Fetching assignments for nurse: {} from {} to {}", nurseId, startDate, endDate);
        return ResponseEntity.ok(nurseRoomAssignmentService.getAssignmentsByDateRange(nurseId, startDate, endDate));
    }

    // ───── CREATE ASSIGNMENT ──────────────────────────────────────────
    @PostMapping
    public ResponseEntity<NurseRoomAssignmentDto> createAssignment(
            @RequestBody NurseRoomAssignmentDto dto) {
        log.info("Creating nurse room assignment for nurse: {} on date: {}", dto.getNurseId(), dto.getAssignmentDate());
        
        // Validation: Check if room is already assigned
        if (nurseRoomAssignmentService.isRoomAlreadyAssigned(dto.getRoomNumber(), dto.getAssignmentDate())) {
            return ResponseEntity.badRequest().build();
        }
        
        NurseRoomAssignmentDto created = nurseRoomAssignmentService.createAssignment(dto);
        return ResponseEntity.ok(created);
    }

    // ───── UPDATE ASSIGNMENT ──────────────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<NurseRoomAssignmentDto> updateAssignment(
            @PathVariable Long id,
            @RequestBody NurseRoomAssignmentDto dto) {
        log.info("Updating nurse room assignment: {}", id);
        try {
            NurseRoomAssignmentDto updated = nurseRoomAssignmentService.updateAssignment(id, dto);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            log.error("Error updating assignment: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    // ───── DELETE ASSIGNMENT ──────────────────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAssignment(@PathVariable Long id) {
        log.info("Deleting nurse room assignment: {}", id);
        try {
            nurseRoomAssignmentService.deleteAssignment(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.error("Error deleting assignment: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }
}
