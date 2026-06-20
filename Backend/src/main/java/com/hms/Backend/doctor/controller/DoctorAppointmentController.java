package com.hms.Backend.doctor.controller;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.doctor.dto.DoctorAppointmentDto;
import com.hms.Backend.doctor.service.DoctorAppointmentService;

// Provides external API access for the frontend to manage doctor appointments.
@RestController
@RequestMapping("/api/doctor/appointments")
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorAppointmentController {

    private final DoctorAppointmentService doctorAppointmentService;

    public DoctorAppointmentController(DoctorAppointmentService doctorAppointmentService) {
        this.doctorAppointmentService = doctorAppointmentService;
    }

    @GetMapping
    public List<DoctorAppointmentDto> getAppointments(@RequestParam(required = false) String doctorCode) {
        return doctorCode == null || doctorCode.isBlank()
            ? doctorAppointmentService.getAppointments()
            : doctorAppointmentService.getAppointmentsForDoctor(doctorCode);
    }

    @PostMapping
    // Sets up and registers a brand new appointment into the database
    public DoctorAppointmentDto createAppointment(@RequestBody DoctorAppointmentDto payload) {
        return doctorAppointmentService.createAppointment(payload);
    }

    @PutMapping("/{id}")
    // Securely saves any updates or changes made to the appointment
    public DoctorAppointmentDto updateAppointment(@PathVariable String id, @RequestBody DoctorAppointmentDto payload) {
        return doctorAppointmentService.updateAppointment(id, payload);
    }

    @DeleteMapping("/{id}")
    // Safely removes the appointment to keep the system clean
    public void deleteAppointment(@PathVariable String id) {
        doctorAppointmentService.deleteAppointment(id);
    }
}