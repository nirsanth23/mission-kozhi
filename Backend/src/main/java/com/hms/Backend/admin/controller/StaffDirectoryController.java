package com.hms.Backend.admin.controller;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.AdminStaffDirectory;
import com.hms.Backend.admin.repository.AdminStaffDirectoryRepository;

@RestController
@RequestMapping("/api/admin/staff-directory")
public class StaffDirectoryController {

    private final AdminStaffDirectoryRepository staffDirectoryRepository;
    private final com.hms.Backend.admin.repository.NurseRepository nurseRepository;
    private final com.hms.Backend.admin.repository.LabTechnicianRepository labTechnicianRepository;

    public StaffDirectoryController(
            AdminStaffDirectoryRepository staffDirectoryRepository,
            com.hms.Backend.admin.repository.NurseRepository nurseRepository,
            com.hms.Backend.admin.repository.LabTechnicianRepository labTechnicianRepository) {
        this.staffDirectoryRepository = staffDirectoryRepository;
        this.nurseRepository = nurseRepository;
        this.labTechnicianRepository = labTechnicianRepository;
    }

    @GetMapping
    public ResponseEntity<?> getDirectory() {
        Map<String, List<String>> grouped = new LinkedHashMap<>();

        // Fetch Real Nurses
        List<String> nurseIds = nurseRepository.findAll().stream()
                .map(com.hms.Backend.admin.model.Nurse::getNurseId)
                .filter(java.util.Objects::nonNull)
                .sorted()
                .toList();
        grouped.put("Nurses", nurseIds);

        // Fetch Real Lab Technicians
        List<String> labTechIds = labTechnicianRepository.findAll().stream()
                .map(com.hms.Backend.admin.model.LabTechnician::getLabTechId)
                .filter(java.util.Objects::nonNull)
                .sorted()
                .toList();
        grouped.put("Lab Technicians", labTechIds);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("staffTypes", Arrays.asList("Nurses", "Lab Technicians"));
        response.put("staffByType", grouped);
        return ResponseEntity.ok(response);
    }

}

