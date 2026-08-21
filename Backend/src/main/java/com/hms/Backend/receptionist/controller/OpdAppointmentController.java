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
    private final com.hms.Backend.receptionist.service.PatientAppointmentService appointmentService;

    public OpdAppointmentController(OpdAppointmentRepository repository, com.hms.Backend.receptionist.service.PatientAppointmentService appointmentService) {
        this.repository = repository;
        this.appointmentService = appointmentService;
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

        // Auto-assign shared Appointment ID (e.g. API26) across Consultation & OPD
        if (appointment.getAppointmentId() == null || appointment.getAppointmentId().trim().isEmpty() || !appointment.getAppointmentId().startsWith("API")) {
            appointment.setAppointmentId(appointmentService.getNextAppointmentId());
        }

        appointment.setCreatedAt(LocalDateTime.now());
        OpdAppointment saved = repository.save(appointment);
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<OpdAppointment> updateStatus(@PathVariable Long id, @RequestBody java.util.Map<String, String> body) {
        return repository.findById(id).map(app -> {
            String status = body.get("status");
            if (status != null) {
                app.setStatus(status);
                repository.save(app);
            }
            return ResponseEntity.ok(app);
        }).orElse(ResponseEntity.notFound().build());
    }
}
