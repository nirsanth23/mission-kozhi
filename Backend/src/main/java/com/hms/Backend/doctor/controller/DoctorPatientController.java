package com.hms.Backend.doctor.controller;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.doctor.dto.DoctorPatientDto;
import com.hms.Backend.doctor.service.DoctorPatientService;

@RestController
@RequestMapping("/api/doctor/patients")
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorPatientController {

    private final DoctorPatientService doctorPatientService;

    public DoctorPatientController(DoctorPatientService doctorPatientService) {
        this.doctorPatientService = doctorPatientService;
    }

    @GetMapping
    public List<DoctorPatientDto> getPatients(
            @org.springframework.web.bind.annotation.RequestParam(required = false, defaultValue = "false") boolean filter) {
        return doctorPatientService.getPatients(filter);
    }

    @GetMapping("/{id}")
    public DoctorPatientDto getPatient(@PathVariable Long id) {
        return doctorPatientService.getPatient(id);
    }
}
