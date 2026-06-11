package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.service.DoctorAvailabilityService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/doctor-availabilities")
public class DoctorAvailabilityController {

    @Autowired
    private DoctorAvailabilityService service;

    /**
     * Get doctor availabilities and summary stats for a specific date.
     * Can filter by department and query (name or specialization).
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getDoctorAvailabilities(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String query) {

        LocalDate targetDate = (date != null) ? date : LocalDate.now();
        Map<String, Object> response = service.getDoctorAvailabilities(targetDate, department, query);
        return ResponseEntity.ok(response);
    }

    /**
     * Add or update notes for a doctor on a specific date.
     */
    @PutMapping("/notes")
    public ResponseEntity<?> saveNotes(
            @RequestParam String doctorId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestBody Map<String, String> body) {

        String notes = body.get("notes");
        service.saveNotes(doctorId, date, notes);
        return ResponseEntity.ok(Map.of("message", "Notes updated successfully"));
    }
}
