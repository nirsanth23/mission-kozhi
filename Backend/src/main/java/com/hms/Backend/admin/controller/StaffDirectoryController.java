package com.hms.Backend.admin.controller;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.AdminStaffDirectory;
import com.hms.Backend.admin.repository.AdminStaffDirectoryRepository;

@RestController
@RequestMapping("/api/admin/staff-directory")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://127.0.0.1:*"})
public class StaffDirectoryController {

    private final AdminStaffDirectoryRepository staffDirectoryRepository;

    public StaffDirectoryController(AdminStaffDirectoryRepository staffDirectoryRepository) {
        this.staffDirectoryRepository = staffDirectoryRepository;
    }

    @GetMapping
    public ResponseEntity<?> getDirectory() {
        if (staffDirectoryRepository.count() == 0) {
            seedDefaultsInternal();
        }

        List<AdminStaffDirectory> rows = staffDirectoryRepository.findAllByOrderByStaffTypeAscStaffIdAsc();
        return ResponseEntity.ok(toDirectoryResponse(rows));
    }

    @PostMapping("/seed-defaults")
    public ResponseEntity<?> seedDefaults() {
        int created = seedDefaultsInternal();
        List<AdminStaffDirectory> rows = staffDirectoryRepository.findAllByOrderByStaffTypeAscStaffIdAsc();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Staff directory seed completed");
        response.put("created", created);
        response.putAll(toDirectoryResponse(rows));
        return ResponseEntity.ok(response);
    }

    private int seedDefaultsInternal() {
        Map<String, List<String>> defaults = defaultDirectory();
        int created = 0;

        for (Map.Entry<String, List<String>> entry : defaults.entrySet()) {
            String staffType = entry.getKey();
            for (String staffId : entry.getValue()) {
                if (staffDirectoryRepository.existsByStaffTypeIgnoreCaseAndStaffIdIgnoreCase(staffType, staffId)) {
                    continue;
                }

                AdminStaffDirectory record = new AdminStaffDirectory();
                record.setStaffType(staffType);
                record.setStaffId(staffId);
                staffDirectoryRepository.save(record);
                created++;
            }
        }

        return created;
    }

    private Map<String, Object> toDirectoryResponse(List<AdminStaffDirectory> rows) {
        Map<String, List<String>> grouped = new LinkedHashMap<>();

        for (AdminStaffDirectory row : rows) {
            grouped.computeIfAbsent(row.getStaffType(), ignored -> new ArrayList<>()).add(row.getStaffId());
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("staffTypes", new ArrayList<>(grouped.keySet()));
        response.put("staffByType", grouped);
        return response;
    }

    private Map<String, List<String>> defaultDirectory() {
        Map<String, List<String>> defaults = new LinkedHashMap<>();
        defaults.put("Nurses", Arrays.asList("N03", "N05", "N07", "N09", "N11", "N12", "N14", "N15", "N18", "N19", "N20", "N22", "N54"));
        defaults.put("Receptionists", Arrays.asList("R3", "R6", "R8", "R11", "R14", "R17", "R18", "R19", "R21", "R23", "R25", "R28", "R30"));
        defaults.put("Lab Technicians", Arrays.asList("L3", "L6", "L8", "L10", "L12", "L15", "L18", "L21", "L24", "L27"));
        defaults.put("Pharmacists", Arrays.asList("P3", "P6", "P9", "P12", "P15", "P18", "P21", "P24", "P27", "P30"));
        return defaults;
    }
}
