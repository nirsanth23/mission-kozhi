package com.hms.Backend.receptionist.controller;

import com.hms.Backend.admin.dto.EmergencyCaseDto;
import com.hms.Backend.receptionist.service.EmergencyCaseService;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/receptionist/emergency")
@RequiredArgsConstructor
public class EmergencyCaseController {

    private final EmergencyCaseService service;

    @GetMapping
    public ResponseEntity<List<EmergencyCaseDto>> getAllCases() {
        return ResponseEntity.ok(service.getAllCases());
    }

    @PostMapping
    public ResponseEntity<EmergencyCaseDto> createCase(@RequestBody EmergencyCaseDto dto) {
        return ResponseEntity.ok(service.createCase(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<EmergencyCaseDto> updateCase(@PathVariable Long id, @RequestBody EmergencyCaseDto dto) {
        return ResponseEntity.ok(service.updateCase(id, dto));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<EmergencyCaseDto> updateStatus(@PathVariable Long id, @RequestBody String status) {
        // Handle raw string body correctly
        String cleanStatus = status.replace("\"", "");
        return ResponseEntity.ok(service.updateStatus(id, cleanStatus));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCase(@PathVariable Long id) {
        service.deleteCase(id);
        return ResponseEntity.ok().build();
    }
}
