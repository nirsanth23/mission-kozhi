package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.service.AdminLabTestService;
import com.hms.Backend.doctor.dto.DoctorLabTestDto;
import com.hms.Backend.lab.model.enums.LabCategory;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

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

    @PostMapping
    public ResponseEntity<DoctorLabTestDto> createLabTest(@RequestBody DoctorLabTestDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminLabTestService.createLabTest(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DoctorLabTestDto> updateLabTest(@PathVariable Long id, @RequestBody DoctorLabTestDto dto) {
        return ResponseEntity.ok(adminLabTestService.updateLabTest(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteLabTest(@PathVariable Long id) {
        adminLabTestService.deleteLabTest(id);
        return ResponseEntity.noContent().build();
    }
}

