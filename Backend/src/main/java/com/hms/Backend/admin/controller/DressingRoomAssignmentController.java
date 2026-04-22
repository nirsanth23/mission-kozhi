package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.DressingRoomAssignmentDto;
import com.hms.Backend.admin.service.DressingRoomAssignmentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/dressing-room-assignment")
@RequiredArgsConstructor
@Slf4j
public class DressingRoomAssignmentController {

    private final DressingRoomAssignmentService dressingRoomAssignmentService;

    // ───── GET ASSIGNMENTS BY DATE ────────────────────────────────────
    @GetMapping("/by-date")
    public ResponseEntity<List<DressingRoomAssignmentDto>> getAssignmentsByDate(
            @RequestParam LocalDate date) {
        log.info("Fetching dressing room assignments for date: {}", date);
        return ResponseEntity.ok(dressingRoomAssignmentService.getAssignmentsByDate(date));
    }

    // ───── GET ASSIGNMENTS FOR SPECIFIC NURSE ─────────────────────────
    @GetMapping("/nurse/{nurseId}")
    public ResponseEntity<List<DressingRoomAssignmentDto>> getAssignmentsForNurse(
            @PathVariable String nurseId,
            @RequestParam LocalDate date) {
        log.info("Fetching dressing room assignments for nurse: {} on date: {}", nurseId, date);
        return ResponseEntity.ok(dressingRoomAssignmentService.getTodayAssignments(nurseId));
    }

    // ───── GET ASSIGNMENTS FOR ROOM ───────────────────────────────────
    @GetMapping("/room/{roomId}")
    public ResponseEntity<List<DressingRoomAssignmentDto>> getAssignmentsForRoom(
            @PathVariable Long roomId,
            @RequestParam LocalDate date) {
        log.info("Fetching dressing room assignments for room: {} on date: {}", roomId, date);
        return ResponseEntity.ok(dressingRoomAssignmentService.getAssignmentsForRoom(roomId, date));
    }

    // ───── CREATE ASSIGNMENT ──────────────────────────────────────────
    @PostMapping
    public ResponseEntity<DressingRoomAssignmentDto> createAssignment(
            @RequestBody DressingRoomAssignmentDto dto) {
        log.info("Creating dressing room assignment for room: {} on date: {}", dto.getRoomId(), dto.getAssignmentDate());
        DressingRoomAssignmentDto created = dressingRoomAssignmentService.createAssignment(dto);
        return ResponseEntity.ok(created);
    }

    // ───── UPDATE ASSIGNMENT ──────────────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<DressingRoomAssignmentDto> updateAssignment(
            @PathVariable Long id,
            @RequestBody DressingRoomAssignmentDto dto) {
        log.info("Updating dressing room assignment: {}", id);
        try {
            DressingRoomAssignmentDto updated = dressingRoomAssignmentService.updateAssignment(id, dto);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            log.error("Error updating assignment: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    // ───── DELETE ASSIGNMENT ──────────────────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAssignment(@PathVariable Long id) {
        log.info("Deleting dressing room assignment: {}", id);
        try {
            dressingRoomAssignmentService.deleteAssignment(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.error("Error deleting assignment: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }
}
