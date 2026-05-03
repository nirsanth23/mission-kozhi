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
    private final com.hms.Backend.admin.repository.DoctorRepository doctorRepository;

    public StaffDirectoryController(
            AdminStaffDirectoryRepository staffDirectoryRepository,
            com.hms.Backend.admin.repository.NurseRepository nurseRepository,
            com.hms.Backend.admin.repository.LabTechnicianRepository labTechnicianRepository,
            com.hms.Backend.admin.repository.DoctorRepository doctorRepository) {
        this.staffDirectoryRepository = staffDirectoryRepository;
        this.nurseRepository = nurseRepository;
        this.labTechnicianRepository = labTechnicianRepository;
        this.doctorRepository = doctorRepository;
    }

    @GetMapping
    public ResponseEntity<?> getDirectory() {
        Map<String, List<Map<String, String>>> grouped = new LinkedHashMap<>();

        // Fetch Real Nurses
        List<Map<String, String>> nurses = nurseRepository.findAll().stream()
                .filter(n -> n.getNurseId() != null)
                .map(n -> {
                    Map<String, String> m = new LinkedHashMap<>();
                    m.put("id", n.getNurseId());
                    m.put("assignment", n.getWardNumber());
                    return m;
                })
                .sorted((a, b) -> a.get("id").compareTo(b.get("id")))
                .toList();
        grouped.put("Nurses", nurses);

        // Fetch Real Lab Technicians
        List<Map<String, String>> labTechs = labTechnicianRepository.findAll().stream()
                .filter(lt -> lt.getLabTechId() != null)
                .map(lt -> {
                    Map<String, String> m = new LinkedHashMap<>();
                    m.put("id", lt.getLabTechId());
                    m.put("assignment", lt.getAssignedLab());
                    return m;
                })
                .sorted((a, b) -> a.get("id").compareTo(b.get("id")))
                .toList();
        grouped.put("Lab Technicians", labTechs);

        // Fetch Real Doctors
        List<Map<String, String>> doctors = doctorRepository.findAll().stream()
                .filter(d -> d.getDoctorId() != null)
                .map(d -> {
                    Map<String, String> m = new LinkedHashMap<>();
                    m.put("id", d.getDoctorId());
                    m.put("assignment", d.getSpecialization());
                    return m;
                })
                .sorted((a, b) -> a.get("id").compareTo(b.get("id")))
                .toList();
        grouped.put("Doctors", doctors);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("staffTypes", Arrays.asList("Nurses", "Lab Technicians", "Doctors"));
        response.put("staffByType", grouped);
        return ResponseEntity.ok(response);
    }

}

