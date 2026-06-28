package com.hms.Backend.doctor.controller;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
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

// Provides external API access to securely issue and manage prescriptions.
@RestController
@RequestMapping("/api/doctor/prescriptions")
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorPrescriptionController {

    private final DoctorPrescriptionService doctorPrescriptionService;

    public DoctorPrescriptionController(DoctorPrescriptionService doctorPrescriptionService) {
        this.doctorPrescriptionService = doctorPrescriptionService;
    }

    @GetMapping
    public List<DoctorPrescriptionDto> getDoctorPrescriptions() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String currentDoctorCode = "HMS-DOC-002"; // default/fallback
        if (authentication != null && authentication.isAuthenticated()
                && authentication.getName() != null
                && !"anonymousUser".equalsIgnoreCase(authentication.getName())) {
            currentDoctorCode = authentication.getName().trim();
        }
        return doctorPrescriptionService.getPrescriptionsByDoctor(currentDoctorCode);
    }

    @GetMapping("/medicines")
    public List<DoctorMedicineDto> getMedicines(@RequestParam(required = false) String query) {
        return doctorPrescriptionService.getMedicines(query);
    }

    @PostMapping
    // Sets up and registers a brand new prescription into the database
    public DoctorPrescriptionDto createPrescription(@RequestBody DoctorPrescriptionCreateRequestDto payload) {
        return doctorPrescriptionService.createPrescription(payload);
    }
}

