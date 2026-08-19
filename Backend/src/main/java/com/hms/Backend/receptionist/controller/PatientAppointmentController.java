package com.hms.Backend.receptionist.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.service.PatientAppointmentService;

@RestController
@RequestMapping("/api/appointments")
public class PatientAppointmentController {

    @Autowired
    private PatientAppointmentService appointmentService;

    @PostMapping("/create")
    public ResponseEntity<PatientAppointment> createAppointment(@RequestBody PatientAppointment appointment) {
        PatientAppointment saved = appointmentService.saveAppointment(appointment);
        return new ResponseEntity<>(saved, HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    public ResponseEntity<PatientAppointment> getAppointmentById(@PathVariable String id) {
        return appointmentService.getAppointmentById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/all")
    public ResponseEntity<List<PatientAppointment>> getAllAppointments() {
        List<PatientAppointment> appointments = appointmentService.getAllAppointments();
        return new ResponseEntity<>(appointments, HttpStatus.OK);
    }

    @PatchMapping("/{id}/arrived")
    public ResponseEntity<PatientAppointment> updateArrivedStatus(@PathVariable String id, @RequestBody Boolean arrived) {
        PatientAppointment updated = appointmentService.updateArrivedStatus(id, arrived);
        return new ResponseEntity<>(updated, HttpStatus.OK);
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<PatientAppointment> updateStatus(@PathVariable String id, @RequestBody java.util.Map<String, String> body) {
        String status = body.get("status");
        PatientAppointment updated = appointmentService.updateStatus(id, status);
        return new ResponseEntity<>(updated, HttpStatus.OK);
    }

    @PatchMapping("/{id}/checkin")
    public ResponseEntity<PatientAppointment> checkInPatient(@PathVariable String id, @RequestParam(required = false, defaultValue = "Cash") String method) {
        PatientAppointment updated = appointmentService.checkInPatient(id, method);
        return new ResponseEntity<>(updated, HttpStatus.OK);
    }

    @PatchMapping("/{id}/undo-checkin")
    public ResponseEntity<PatientAppointment> undoCheckInPatient(@PathVariable String id) {
        PatientAppointment updated = appointmentService.undoCheckInPatient(id);
        return new ResponseEntity<>(updated, HttpStatus.OK);
    }

    @GetMapping("/{id}/fees")
    public ResponseEntity<java.util.Map<String, Double>> getFees(@PathVariable String id) {
        return ResponseEntity.ok(appointmentService.getFeesForAppointment(id));
    }

    @GetMapping("/today")
    public ResponseEntity<List<PatientAppointment>> getTodayAppointments() {
        String today = java.time.LocalDate.now().toString();
        List<PatientAppointment> all = appointmentService.getAllAppointments();
        List<PatientAppointment> todayList = all.stream()
            .filter(a -> today.equals(a.getAppointmentDate()))
            .sorted(java.util.Comparator.comparing(a -> a.getAppointmentTime() != null ? a.getAppointmentTime() : ""))
            .collect(java.util.stream.Collectors.toList());
        return ResponseEntity.ok(todayList);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAppointment(@PathVariable String id) {
        appointmentService.deleteAppointment(id);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    @PutMapping("/{id}")
    public ResponseEntity<PatientAppointment> updateAppointment(@PathVariable String id, @RequestBody PatientAppointment appointment) {
        appointment.setAppointmentId(id);
        PatientAppointment updated = appointmentService.saveAppointment(appointment);
        return new ResponseEntity<>(updated, HttpStatus.OK);
    }

    @GetMapping("/next-no")
    public ResponseEntity<Integer> getNextNo(
            @RequestParam String doctorName,
            @RequestParam String date,
            @RequestParam String time) {
        return ResponseEntity.ok(appointmentService.getNextAppointmentNo(doctorName, date, time));
    }

    @GetMapping("/remaining-slots")
    public ResponseEntity<Integer> getRemainingSlots(
            @RequestParam String doctorName,
            @RequestParam String date,
            @RequestParam String time) {
        return ResponseEntity.ok(appointmentService.getRemainingSlots(doctorName, date, time));
    }

    @GetMapping("/check-duplicate")
    public ResponseEntity<java.util.Map<String, Object>> checkDuplicate(
            @RequestParam(required = false) String patientId,
            @RequestParam(required = false) String patientName,
            @RequestParam String doctorName,
            @RequestParam String date,
            @RequestParam(required = false) String excludeId) {
        boolean duplicate = appointmentService.isDuplicateAppointment(patientId, patientName, doctorName, date, excludeId);
        return ResponseEntity.ok(java.util.Map.of("duplicate", duplicate));
    }
}
