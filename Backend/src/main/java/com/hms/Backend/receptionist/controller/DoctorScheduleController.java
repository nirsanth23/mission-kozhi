package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.service.DoctorScheduleService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/doctor-schedules")
public class DoctorScheduleController {

    @Autowired
    private DoctorScheduleService service;

    /**
     * Get doctor schedules and summary stats for a specific date.
     * Can filter by department and query (name or specialization).
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getDoctorSchedules(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String query) {

        LocalDate targetDate = (date != null) ? date : LocalDate.now();
        Map<String, Object> response = service.getDoctorSchedules(targetDate, department, query);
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
