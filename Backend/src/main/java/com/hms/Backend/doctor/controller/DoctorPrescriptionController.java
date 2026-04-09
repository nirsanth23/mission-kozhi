package com.hms.Backend.doctor.controller;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.doctor.dto.DoctorMedicineDto;
import com.hms.Backend.doctor.dto.DoctorPrescriptionCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorPrescriptionDto;
import com.hms.Backend.doctor.service.DoctorPrescriptionService;

@RestController
@RequestMapping("/api/doctor/prescriptions")
@CrossOrigin(originPatterns = "http://localhost:*")
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorPrescriptionController {

    private final DoctorPrescriptionService doctorPrescriptionService;

    public DoctorPrescriptionController(DoctorPrescriptionService doctorPrescriptionService) {
        this.doctorPrescriptionService = doctorPrescriptionService;
    }

    @GetMapping("/medicines")
    public List<DoctorMedicineDto> getMedicines(@RequestParam(required = false) String query) {
        return doctorPrescriptionService.getMedicines(query);
    }

    @PostMapping
    public DoctorPrescriptionDto createPrescription(@RequestBody DoctorPrescriptionCreateRequestDto payload) {
        return doctorPrescriptionService.createPrescription(payload);
    }
}
