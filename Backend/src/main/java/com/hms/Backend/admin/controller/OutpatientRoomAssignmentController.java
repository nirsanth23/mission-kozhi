package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.OutpatientRoomAssignmentDto;
import com.hms.Backend.admin.service.OutpatientRoomAssignmentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/outpatient-room-assignment")
@RequiredArgsConstructor
@Slf4j
public class OutpatientRoomAssignmentController {

    private final OutpatientRoomAssignmentService outpatientRoomAssignmentService;

    // ───── GET ASSIGNMENTS BY DATE ────────────────────────────────────
    @GetMapping("/by-date")
    public ResponseEntity<List<OutpatientRoomAssignmentDto>> getAssignmentsByDate(
            @RequestParam LocalDate date) {
        log.info("Fetching outpatient room assignments for date: {}", date);
        return ResponseEntity.ok(outpatientRoomAssignmentService.getAssignmentsByDate(date));
    }

    // ───── GET ASSIGNMENTS FOR SPECIFIC NURSE ─────────────────────────
    @GetMapping("/nurse/{nurseId}")
    public ResponseEntity<List<OutpatientRoomAssignmentDto>> getAssignmentsForNurse(
            @PathVariable String nurseId,
            @RequestParam LocalDate date) {
        log.info("Fetching outpatient assignments for nurse: {} on date: {}", nurseId, date);
        return ResponseEntity.ok(outpatientRoomAssignmentService.getTodayAssignments(nurseId));
    }

    // ───── GET ASSIGNMENTS FOR SPECIFIC DOCTOR ────────────────────────
    @GetMapping("/doctor/{doctorId}")
    public ResponseEntity<List<OutpatientRoomAssignmentDto>> getAssignmentsForDoctor(
            @PathVariable String doctorId) {
        log.info("Fetching outpatient assignments for doctor: {}", doctorId);
        return ResponseEntity.ok(outpatientRoomAssignmentService.getTodayAssignmentsForDoctor(doctorId));
    }

    // ───── GET ASSIGNMENTS FOR ROOM ───────────────────────────────────
    @GetMapping("/room/{roomId}")
    public ResponseEntity<List<OutpatientRoomAssignmentDto>> getAssignmentsForRoom(
            @PathVariable Long roomId,
            @RequestParam LocalDate date) {
        log.info("Fetching outpatient assignments for room: {} on date: {}", roomId, date);
        return ResponseEntity.ok(outpatientRoomAssignmentService.getAssignmentsForRoom(roomId, date));
    }

    // ───── CREATE ASSIGNMENT ──────────────────────────────────────────
    @PostMapping
    public ResponseEntity<?> createAssignment(
            @RequestBody OutpatientRoomAssignmentDto dto) {
        log.info("Creating outpatient room assignment for room: {} on date: {}", dto.getRoomId(), dto.getAssignmentDate());
        
        try {
            OutpatientRoomAssignmentDto created = outpatientRoomAssignmentService.createAssignment(dto);
            return ResponseEntity.ok(created);
        } catch (RuntimeException e) {
            log.error("Error creating assignment: {}", e.getMessage());
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ───── UPDATE ASSIGNMENT ──────────────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<OutpatientRoomAssignmentDto> updateAssignment(
            @PathVariable Long id,
            @RequestBody OutpatientRoomAssignmentDto dto) {
        log.info("Updating outpatient room assignment: {}", id);
        try {
            OutpatientRoomAssignmentDto updated = outpatientRoomAssignmentService.updateAssignment(id, dto);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            log.error("Error updating assignment: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    // ───── DELETE ASSIGNMENT ──────────────────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAssignment(@PathVariable Long id) {
        log.info("Deleting outpatient room assignment: {}", id);
        try {
            outpatientRoomAssignmentService.deleteAssignment(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.error("Error deleting assignment: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }
}
