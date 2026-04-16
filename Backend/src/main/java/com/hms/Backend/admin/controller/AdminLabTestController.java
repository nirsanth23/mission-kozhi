package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.service.AdminLabTestService;
import com.hms.Backend.doctor.dto.DoctorLabTestDto;
import com.hms.Backend.lab.model.enums.LabCategory;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/lab-tests")
@RequiredArgsConstructor
public class AdminLabTestController {

    private final AdminLabTestService adminLabTestService;

    @GetMapping
    public ResponseEntity<List<DoctorLabTestDto>> getAllLabTests() {
        return ResponseEntity.ok(adminLabTestService.getAllLabTests());
    }

    @GetMapping("/{lab}")
    public ResponseEntity<List<DoctorLabTestDto>> getLabTestsByCategory(@PathVariable String lab) {
        try {
            LabCategory category = LabCategory.valueOf(lab.toUpperCase());
            return ResponseEntity.ok(adminLabTestService.getLabTestsByCategory(category));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }
}
