package com.hms.Backend.lab.controller;

import com.hms.Backend.admin.dto.LabTechnicianDto;
import com.hms.Backend.lab.dto.ActiveTestDto;
import com.hms.Backend.lab.dto.LabAvailabilityDto;
import com.hms.Backend.lab.dto.LabResultTemplateDto;
import com.hms.Backend.lab.dto.LabDashboardResponseDto;
import com.hms.Backend.lab.dto.LabRequestItemDto;
import com.hms.Backend.lab.dto.LabResultSubmissionDto;
import com.hms.Backend.lab.model.LabReport;
import com.hms.Backend.lab.service.LabPortalService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/lab")
@RequiredArgsConstructor
public class LabPortalController {

    private final LabPortalService labPortalService;

    @GetMapping("/profile")
    public ResponseEntity<LabTechnicianDto> getProfile() {
        return ResponseEntity.ok(labPortalService.getCurrentlyLoggedInTechnicianProfile());
    }

    @PutMapping("/profile")
    public ResponseEntity<LabTechnicianDto> updateProfile(@RequestBody LabTechnicianDto dto) {
        return ResponseEntity.ok(labPortalService.updateCurrentlyLoggedInTechnicianProfile(dto));
    }

    @GetMapping("/requests")
    public ResponseEntity<List<LabRequestItemDto>> getRequests(@RequestParam(required = false) String status) {
        return ResponseEntity.ok(labPortalService.getLabRequests(status));
    }

    @GetMapping("/requests/{id}")
    public ResponseEntity<LabRequestItemDto> getRequestDetails(@PathVariable Long id) {
        return ResponseEntity.ok(labPortalService.getRequestItemDetails(id));
    }


    @PostMapping("/requests/{id}/take")
    public ResponseEntity<LabRequestItemDto> takeTest(@PathVariable Long id) {
        return ResponseEntity.ok(labPortalService.takeTest(id));
    }

    @PostMapping("/requests/{id}/collect-sample")
    public ResponseEntity<LabRequestItemDto> collectSample(@PathVariable Long id) {
        return ResponseEntity.ok(labPortalService.collectSample(id));
    }

    @PostMapping("/requests/{id}/send-to-machine")
    public ResponseEntity<LabRequestItemDto> sendToMachine(@PathVariable Long id) {
        return ResponseEntity.ok(labPortalService.sendToMachine(id));
    }

    @PostMapping("/requests/{id}/submit-result")
    public ResponseEntity<Void> submitResult(
            @PathVariable Long id,
            @RequestPart(value = "result", required = false) LabResultSubmissionDto submission,
            @RequestPart(value = "file", required = false) MultipartFile file) {
        labPortalService.submitResult(id, submission, file);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/reports/{requestId}")
    public ResponseEntity<LabReport> getReport(@PathVariable Long requestId) {
        return ResponseEntity.ok(labPortalService.getReport(requestId));
    }

    @GetMapping("/my-active-tests")
    public ResponseEntity<List<ActiveTestDto>> getMyActiveTests() {
        return ResponseEntity.ok(labPortalService.getMyActiveTests());
    }

    @GetMapping("/dashboard")
    public ResponseEntity<LabDashboardResponseDto> getDashboard() {
        return ResponseEntity.ok(labPortalService.getDashboardStats());
    }

    @GetMapping("/availability")
    public ResponseEntity<List<LabAvailabilityDto>> getAvailability() {
        return ResponseEntity.ok(labPortalService.getTestsForAvailability());
    }

    @PatchMapping("/availability/{id}/toggle")
    public ResponseEntity<LabAvailabilityDto> toggleAvailability(@PathVariable Long id) {
        return ResponseEntity.ok(labPortalService.toggleTestStatus(id));
    }

    @GetMapping("/requests/{itemId}/result-template")
    public ResponseEntity<LabResultTemplateDto> getResultTemplate(@PathVariable Long itemId) {
        return ResponseEntity.ok(labPortalService.getResultTemplate(itemId));
    }
}
