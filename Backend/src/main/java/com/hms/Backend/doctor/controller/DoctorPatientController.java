package com.hms.Backend.doctor.controller;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.doctor.dto.DoctorPatientDto;
import com.hms.Backend.doctor.service.DoctorPatientService;

@RestController
@RequestMapping("/api/doctor/patients")
@CrossOrigin(originPatterns = "http://localhost:*")
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorPatientController {

    private final DoctorPatientService doctorPatientService;

    public DoctorPatientController(DoctorPatientService doctorPatientService) {
        this.doctorPatientService = doctorPatientService;
    }

    @GetMapping
    public List<DoctorPatientDto> getPatients() {
        return doctorPatientService.getPatients();
    }

    @GetMapping("/{id}")
    public DoctorPatientDto getPatient(@PathVariable Long id) {
        return doctorPatientService.getPatient(id);
    }
}