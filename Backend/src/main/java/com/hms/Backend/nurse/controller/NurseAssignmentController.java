package com.hms.Backend.nurse.controller;

import com.hms.Backend.admin.dto.*;
import com.hms.Backend.admin.service.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/nurse/assignments")
@RequiredArgsConstructor
@Slf4j
public class NurseAssignmentController {

    private final NurseRoomAssignmentService nurseRoomAssignmentService;
    private final OutpatientRoomAssignmentService outpatientRoomAssignmentService;
    private final DressingRoomAssignmentService dressingRoomAssignmentService;
    private final LabAssignmentService labAssignmentService;
    private final OperationTheatreAssignmentService operationTheatreAssignmentService;

    // ───── GET TODAY'S ALL ASSIGNMENTS ────────────────────────────────
    @GetMapping("/today/{nurseId}")
    public ResponseEntity<Map<String, Object>> getTodayAssignments(@PathVariable String nurseId) {
        log.info("Fetching today's assignments for nurse: {}", nurseId);
        
        Map<String, Object> allAssignments = new HashMap<>();
        allAssignments.put("roomAssignments", nurseRoomAssignmentService.getTodayAssignments(nurseId));
        allAssignments.put("outpatientRoomAssignments", outpatientRoomAssignmentService.getTodayAssignments(nurseId));
        allAssignments.put("dressingRoomAssignments", dressingRoomAssignmentService.getTodayAssignments(nurseId));
        allAssignments.put("labAssignments", labAssignmentService.getTodayAssignments(nurseId));
        allAssignments.put("otAssignments", operationTheatreAssignmentService.getTodayAssignments(nurseId));
        
        return ResponseEntity.ok(allAssignments);
    }

    // ───── GET ROOM ASSIGNMENTS ────────────────────────────────────────
    @GetMapping("/rooms/{nurseId}")
    public ResponseEntity<List<NurseRoomAssignmentDto>> getRoomAssignments(
            @PathVariable String nurseId,
            @RequestParam(required = false) LocalDate date) {
        LocalDate queryDate = date != null ? date : LocalDate.now();
        log.info("Fetching room assignments for nurse: {} on date: {}", nurseId, queryDate);
        return ResponseEntity.ok(nurseRoomAssignmentService.getRoomAssignmentsForNurseOnDate(nurseId, queryDate));
    }

    // ───── GET OUTPATIENT ROOM ASSIGNMENTS ─────────────────────────────
    @GetMapping("/outpatient-rooms/{nurseId}")
    public ResponseEntity<List<OutpatientRoomAssignmentDto>> getOutpatientRoomAssignments(
            @PathVariable String nurseId,
            @RequestParam(required = false) LocalDate date) {
        LocalDate queryDate = date != null ? date : LocalDate.now();
        log.info("Fetching outpatient room assignments for nurse: {} on date: {}", nurseId, queryDate);
        return ResponseEntity.ok(outpatientRoomAssignmentService.getTodayAssignments(nurseId));
    }

    // ───── GET DRESSING ROOM ASSIGNMENTS ───────────────────────────────
    @GetMapping("/dressing-rooms/{nurseId}")
    public ResponseEntity<List<DressingRoomAssignmentDto>> getDressingRoomAssignments(
            @PathVariable String nurseId,
            @RequestParam(required = false) LocalDate date) {
        LocalDate queryDate = date != null ? date : LocalDate.now();
        log.info("Fetching dressing room assignments for nurse: {} on date: {}", nurseId, queryDate);
        return ResponseEntity.ok(dressingRoomAssignmentService.getTodayAssignments(nurseId));
    }

    // ───── GET LAB ASSIGNMENTS ────────────────────────────────────────
    @GetMapping("/lab/{nurseId}")
    public ResponseEntity<List<LabAssignmentDto>> getLabAssignments(
            @PathVariable String nurseId,
            @RequestParam(required = false) LocalDate date) {
        LocalDate queryDate = date != null ? date : LocalDate.now();
        log.info("Fetching lab assignments for nurse: {} on date: {}", nurseId, queryDate);
        return ResponseEntity.ok(labAssignmentService.getTodayAssignments(nurseId));
    }

    // ───── GET OPERATION THEATRE ASSIGNMENTS ───────────────────────────
    @GetMapping("/operation-theatre/{nurseId}")
    public ResponseEntity<List<OperationTheatreAssignmentDto>> getOTAssignments(
            @PathVariable String nurseId,
            @RequestParam(required = false) LocalDate date) {
        LocalDate queryDate = date != null ? date : LocalDate.now();
        log.info("Fetching OT assignments for nurse: {} on date: {}", nurseId, queryDate);
        return ResponseEntity.ok(operationTheatreAssignmentService.getTodayAssignments(nurseId));
    }

    // ───── GET ASSIGNMENT SUMMARY ──────────────────────────────────────
    @GetMapping("/summary/{nurseId}")
    public ResponseEntity<Map<String, Object>> getAssignmentSummary(@PathVariable String nurseId) {
        log.info("Fetching assignment summary for nurse: {}", nurseId);
        
        List<NurseRoomAssignmentDto> rooms = nurseRoomAssignmentService.getTodayAssignments(nurseId);
        List<OutpatientRoomAssignmentDto> opd = outpatientRoomAssignmentService.getTodayAssignments(nurseId);
        List<DressingRoomAssignmentDto> dressing = dressingRoomAssignmentService.getTodayAssignments(nurseId);
        List<LabAssignmentDto> labs = labAssignmentService.getTodayAssignments(nurseId);
        List<OperationTheatreAssignmentDto> ot = operationTheatreAssignmentService.getTodayAssignments(nurseId);
        
        Map<String, Object> summary = new HashMap<>();
        summary.put("date", LocalDate.now());
        summary.put("totalAssignments", rooms.size() + opd.size() + dressing.size() + labs.size() + ot.size());
        summary.put("roomCount", rooms.size());
        summary.put("opdCount", opd.size());
        summary.put("dressingCount", dressing.size());
        summary.put("labCount", labs.size());
        summary.put("otCount", ot.size());
        
        return ResponseEntity.ok(summary);
    }
}
