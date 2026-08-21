package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.Surgery;
import com.hms.Backend.admin.dto.OTDashboardStats;
import com.hms.Backend.admin.service.SurgeryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/surgeries")
@CrossOrigin(origins = "*")
public class SurgeryController {

    private final SurgeryService surgeryService;

    @Autowired
    public SurgeryController(SurgeryService surgeryService) {
        this.surgeryService = surgeryService;
    }

    @GetMapping("/patient/{patientId}")
    public ResponseEntity<List<Surgery>> getSurgeriesByPatientId(@PathVariable String patientId) {
        // We can inject SurgeryRepository or add a method to SurgeryService.
        // Actually, SurgeryService doesn't have getSurgeriesByPatientId, so we should add it there. Wait, we can just add the endpoint and fix the service.
        return ResponseEntity.ok(surgeryService.getSurgeriesByPatientId(patientId));
    }

    @GetMapping
    public ResponseEntity<List<Surgery>> getAllSurgeries(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String doctorId,
            @RequestParam(required = false) String search) {
        if (search != null && !search.trim().isEmpty()) {
            return ResponseEntity.ok(surgeryService.searchSurgeries(search.trim()));
        }
        if (doctorId != null && !doctorId.isEmpty()) {
            return ResponseEntity.ok(surgeryService.getSurgeriesByDoctorId(doctorId));
        }
        if (date != null) {
            return ResponseEntity.ok(surgeryService.getSurgeriesByDate(date));
        }
        return ResponseEntity.ok(surgeryService.getAllSurgeries());
    }

    @GetMapping("/dashboard")
    public ResponseEntity<OTDashboardStats> getDashboardStats(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        if (date == null) {
            date = LocalDate.now();
        }
        return ResponseEntity.ok(surgeryService.getDashboardStats(date));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Surgery> getSurgeryById(@PathVariable Long id) {
        return surgeryService.getSurgeryById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createSurgery(@RequestBody Surgery surgery) {
        try {
            return ResponseEntity.ok(surgeryService.createSurgery(surgery));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateSurgery(@PathVariable Long id, @RequestBody Surgery surgery) {
        try {
            return ResponseEntity.ok(surgeryService.updateSurgery(id, surgery));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", e.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSurgery(@PathVariable Long id) {
        surgeryService.deleteSurgery(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/start")
    public ResponseEntity<?> startSurgery(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(surgeryService.startSurgery(id));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PutMapping("/{id}/end")
    public ResponseEntity<?> endSurgery(@PathVariable Long id, @RequestBody(required = false) java.util.Map<String, String> payload) {
        try {
            String notes = (payload != null && payload.containsKey("observationNotes")) ? payload.get("observationNotes") : null;
            return ResponseEntity.ok(surgeryService.endSurgery(id, notes));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/availability")
    public ResponseEntity<List<com.hms.Backend.admin.dto.OTAvailabilityDTO>> getOTAvailability(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam String startTime,
            @RequestParam String endTime) {
        return ResponseEntity.ok(surgeryService.getOTAvailability(
                date, 
                java.time.LocalTime.parse(startTime), 
                java.time.LocalTime.parse(endTime)
        ));
    }
}
