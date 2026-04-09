package com.hms.Backend.doctor.controller;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.CrossOrigin;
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

@RestController
@RequestMapping("/api/doctor/appointments")
@CrossOrigin(originPatterns = "http://localhost:*")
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
    public DoctorAppointmentDto createAppointment(@RequestBody DoctorAppointmentDto payload) {
        return doctorAppointmentService.createAppointment(payload);
    }

    @PutMapping("/{id}")
    public DoctorAppointmentDto updateAppointment(@PathVariable Long id, @RequestBody DoctorAppointmentDto payload) {
        return doctorAppointmentService.updateAppointment(id, payload);
    }

    @DeleteMapping("/{id}")
    public void deleteAppointment(@PathVariable Long id) {
        doctorAppointmentService.deleteAppointment(id);
    }
}