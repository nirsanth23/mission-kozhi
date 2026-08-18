package com.hms.Backend.nurse.controller;

import com.hms.Backend.nurse.model.SurgeryNursingEvent;
import com.hms.Backend.nurse.model.SurgeryNursingRecord;
import com.hms.Backend.nurse.service.NurseSurgeryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/nurse/surgeries")
public class NurseSurgeryController {

    @Autowired
    private NurseSurgeryService nurseSurgeryService;

    @Autowired
    private com.hms.Backend.nurse.service.NurseContextService nurseContextService;

    private String getLoggedInNurseId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    @GetMapping("/dashboard-stats")
    public ResponseEntity<Map<String, Object>> getOTDashboardStats() {
        try {
            String nurseId = getLoggedInNurseId();
            Map<String, Object> stats = nurseSurgeryService.getOTDashboardStats(nurseId);
            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/today")
    public ResponseEntity<List<Map<String, Object>>> getTodaySurgeries() {
        String nurseId = getLoggedInNurseId();
        return ResponseEntity.ok(nurseSurgeryService.getTodaySurgeries(nurseId));
    }

    @GetMapping("/history")
    public ResponseEntity<List<Map<String, Object>>> getCompletedSurgeries() {
        String nurseId = getLoggedInNurseId();
        return ResponseEntity.ok(nurseSurgeryService.getCompletedSurgeries(nurseId));
    }

    @GetMapping("/current")
    public ResponseEntity<Map<String, Object>> getCurrentSurgery() {
        String nurseId = getLoggedInNurseId();
        Map<String, Object> current = nurseSurgeryService.getCurrentSurgery(nurseId);
        if (current == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(current);
    }

    @GetMapping("/{surgeryId}/record")
    public ResponseEntity<?> getSurgeryRecord(@PathVariable Long surgeryId) {
        try {
            String nurseId = getLoggedInNurseId();
            return ResponseEntity.ok(nurseSurgeryService.getSurgeryRecord(surgeryId, nurseId));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{surgeryId}/record")
    public ResponseEntity<?> saveRecord(@PathVariable Long surgeryId, @RequestBody SurgeryNursingRecord newRecord) {
        try {
            String nurseId = getLoggedInNurseId();
            nurseContextService.requireActiveDuty(nurseId);
            SurgeryNursingRecord saved = nurseSurgeryService.saveRecord(surgeryId, nurseId, newRecord);
            return ResponseEntity.ok(saved);
        } catch (com.hms.Backend.nurse.exception.NurseDutyException | com.hms.Backend.nurse.exception.NurseValidationException e) {
            throw e;
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{surgeryId}/events")
    public ResponseEntity<?> addEvent(@PathVariable Long surgeryId, @RequestBody SurgeryNursingEvent event) {
        try {
            String nurseId = getLoggedInNurseId();
            nurseContextService.requireActiveDuty(nurseId);
            SurgeryNursingEvent saved = nurseSurgeryService.addEvent(surgeryId, nurseId, event);
            return ResponseEntity.ok(saved);
        } catch (com.hms.Backend.nurse.exception.NurseDutyException | com.hms.Backend.nurse.exception.NurseValidationException e) {
            throw e;
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", e.getMessage()));
        }
    }

    @ExceptionHandler(com.hms.Backend.nurse.exception.NurseValidationException.class)
    public ResponseEntity<Map<String, Object>> handleValidationException(com.hms.Backend.nurse.exception.NurseValidationException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "code", ex.getCode(),
                "message", ex.getMessage()
        ));
    }
}
