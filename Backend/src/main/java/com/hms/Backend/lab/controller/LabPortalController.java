package com.hms.Backend.lab.controller;

import com.hms.Backend.admin.dto.LabTechnicianDto;
import com.hms.Backend.lab.dto.*;
import com.hms.Backend.lab.model.LabReportPdf;
import com.hms.Backend.lab.repository.LabReportPdfRepository;
import com.hms.Backend.lab.service.LabPortalService;
import com.hms.Backend.lab.service.LabInventoryPdfService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.multipart.MultipartFile;
import jakarta.servlet.http.HttpServletRequest;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/lab")
@RequiredArgsConstructor
public class LabPortalController {

    private final LabPortalService labPortalService;
    private final LabReportPdfRepository pdfRepository;
    private final LabInventoryPdfService inventoryPdfService;

    @Value("${app.upload.dir:uploads}")
    private String baseUploadDir;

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
    public ResponseEntity<LabResultSubmissionResponseDto> submitResult(
            @PathVariable Long id,
            @RequestPart(value = "result", required = false) LabResultSubmissionDto submission,
            @RequestPart(value = "file", required = false) MultipartFile file) {
        return ResponseEntity.ok(labPortalService.submitResult(id, submission, file));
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

    @GetMapping("/reports/file/**")
    public ResponseEntity<Resource> getReportFile(HttpServletRequest request) {
        String path = request.getRequestURI().split("/reports/file/")[1];
        try {
            Path filePath = Paths.get(baseUploadDir).resolve("lab-reports").resolve(path);
            Resource resource = new UrlResource(filePath.toUri());

            if (resource.exists() && resource.isReadable()) {
                return ResponseEntity.ok()
                        .contentType(MediaType.APPLICATION_PDF)
                        .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                        .header(HttpHeaders.CONTENT_LENGTH, String.valueOf(resource.contentLength()))
                        .body(resource);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }



    @GetMapping("/reports/item/{requestItemId}")
    public ResponseEntity<LabReportPdf> getReportByItem(@PathVariable Long requestItemId) {
        return pdfRepository.findByRequestItemId(requestItemId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/inventory/generate-pdf")
    public ResponseEntity<Map<String, String>> generateInventoryPdf(@RequestBody LabInventoryPdfRequest request) {
        try {
            String pdfUrl = inventoryPdfService.generateInventoryPdf(request);
            return ResponseEntity.ok(Map.of("pdfUrl", pdfUrl));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/inventory/reports/file/**")
    public ResponseEntity<Resource> getInventoryReportFile(HttpServletRequest request) {
        try {
            String fullPath = (String) request
                    .getAttribute(org.springframework.web.servlet.HandlerMapping.PATH_WITHIN_HANDLER_MAPPING_ATTRIBUTE);
            String bestMatchPattern = (String) request
                    .getAttribute(org.springframework.web.servlet.HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
            String path = new org.springframework.util.AntPathMatcher().extractPathWithinPattern(bestMatchPattern,
                    fullPath);

            Path filePath = Paths.get(baseUploadDir).resolve("inventory-reports").resolve(path);
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists()) {
                return ResponseEntity.ok()
                        .contentType(MediaType.APPLICATION_PDF)
                        .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                        .body(resource);
            }
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }
    @GetMapping("/my-reports")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<List<LabReportPdf>> getMyReports(
            @RequestParam(required = false) String patientCode,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(required = false) String testName) {
        return ResponseEntity.ok(labPortalService.getMyReports(patientCode, fromDate, toDate, testName));
    }
}
