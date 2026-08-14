package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.OpdAppointment;
import com.hms.Backend.receptionist.repository.OpdAppointmentRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/receptionist/opd-appointments")
public class OpdAppointmentController {

    private final OpdAppointmentRepository repository;

    public OpdAppointmentController(OpdAppointmentRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ResponseEntity<List<OpdAppointment>> getAllOpdAppointments() {
        return ResponseEntity.ok(repository.findAllByOrderByIdDesc());
    }

    @PostMapping
    public ResponseEntity<OpdAppointment> createOpdAppointment(@RequestBody OpdAppointment appointment) {
        if (appointment.getDate() == null || appointment.getDate().trim().isEmpty()) {
            appointment.setDate(LocalDate.now().toString());
        }
        appointment.setCreatedAt(LocalDateTime.now());
        OpdAppointment saved = repository.save(appointment);
        return ResponseEntity.ok(saved);
    }
}
