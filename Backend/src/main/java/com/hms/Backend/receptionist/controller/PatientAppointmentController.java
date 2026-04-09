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
    private PatientAppointmentService patientAppointmentService;

    @PostMapping("/create")
    public ResponseEntity<PatientAppointment> createAppointment(@RequestBody PatientAppointment appointment) {
        PatientAppointment saved = patientAppointmentService.saveAppointment(appointment);
        return new ResponseEntity<>(saved, HttpStatus.CREATED);
    }

    @GetMapping("/all")
    public ResponseEntity<List<PatientAppointment>> getAllAppointments() {
        List<PatientAppointment> appointments = patientAppointmentService.getAllAppointments();
        return new ResponseEntity<>(appointments, HttpStatus.OK);
    }

    @PatchMapping("/{id}/arrived")
    public ResponseEntity<PatientAppointment> updateArrivedStatus(@PathVariable Long id, @RequestBody Boolean arrived) {
        PatientAppointment updated = patientAppointmentService.updateArrivedStatus(id, arrived);
        return new ResponseEntity<>(updated, HttpStatus.OK);
    }
}
