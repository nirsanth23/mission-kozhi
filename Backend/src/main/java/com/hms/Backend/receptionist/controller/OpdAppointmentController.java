package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.OpdAppointment;
import com.hms.Backend.receptionist.repository.OpdAppointmentRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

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

    @GetMapping("/next-number")
    public ResponseEntity<Map<String, Object>> getNextAppointmentNumber(@RequestParam(required = false) String date) {
        String queryDate = (date != null && !date.trim().isEmpty()) ? date.trim() : LocalDate.now().toString();
        long countToday = repository.countByDate(queryDate);
        long nextNo = countToday + 1;
        return ResponseEntity.ok(Map.of(
            "date", queryDate,
            "nextAppointmentNo", nextNo
        ));
    }

    @PostMapping
    public ResponseEntity<OpdAppointment> createOpdAppointment(@RequestBody OpdAppointment appointment) {
        if (appointment.getDate() == null || appointment.getDate().trim().isEmpty()) {
            appointment.setDate(LocalDate.now().toString());
        }
        
        // Auto-assign appointment number for today if not provided
        if (appointment.getAppointmentNo() == null || appointment.getAppointmentNo().trim().isEmpty() || appointment.getAppointmentNo().equals("0")) {
            long countToday = repository.countByDate(appointment.getDate());
            appointment.setAppointmentNo(String.valueOf(countToday + 1));
        }

        if (appointment.getDoctorName() == null || appointment.getDoctorName().trim().isEmpty()) {
            appointment.setDoctorName("OPD Doctor");
        }
        if (appointment.getRoomNo() == null || appointment.getRoomNo().trim().isEmpty()) {
            appointment.setRoomNo("OPD Room");
        }

        appointment.setCreatedAt(LocalDateTime.now());
        OpdAppointment saved = repository.save(appointment);
        return ResponseEntity.ok(saved);
    }
}
