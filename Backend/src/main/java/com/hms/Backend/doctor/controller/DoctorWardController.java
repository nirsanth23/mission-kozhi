package com.hms.Backend.doctor.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.doctor.dto.DoctorWardPatientDto;
import com.hms.Backend.doctor.service.DoctorWardService;

@RestController
@RequestMapping("/api/doctor/ward")
public class DoctorWardController {

    @Autowired
    private DoctorWardService doctorWardService;

    @GetMapping("/patients")
    // Retrieves a complete list of current ward patients from the system
    public ResponseEntity<List<DoctorWardPatientDto>> getCurrentWardPatients() {
        return ResponseEntity.ok(doctorWardService.getCurrentWardPatients());
    }
}