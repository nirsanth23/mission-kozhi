package com.hms.Backend.lab.controller;

import com.hms.Backend.admin.dto.LabTechnicianDto;
import com.hms.Backend.lab.dto.*;
import com.hms.Backend.lab.model.LabReportPdf;
import com.hms.Backend.lab.repository.LabReportPdfRepository;
import com.hms.Backend.lab.service.LabPortalService;
import com.hms.Backend.lab.service.LabInventoryPdfService;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.hms.Backend.admin.annotation.Auditable;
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

    @Value("${app.upload.dir:${upload.dir:uploads}}")
    private String baseUploadDir;

    // Fetch logged in technician's profile
    @GetMapping("/profile")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabTechnicianDto> getProfile() {
        return ResponseEntity.ok(labPortalService.getCurrentlyLoggedInTechnicianProfile());
    }

    // Update technician's profile information
    @PutMapping("/profile")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabTechnicianDto> updateProfile(@RequestBody LabTechnicianDto dto) {
        return ResponseEntity.ok(labPortalService.updateCurrentlyLoggedInTechnicianProfile(dto));
    }

    // Upload technician's signature image
    @PostMapping("/profile/signature")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<?> uploadSignature(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(labPortalService.uploadSignature(file));
    }

    // Get current technician's signature URL
    @GetMapping("/profile/signature")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<?> getSignature() {
        return ResponseEntity.ok(labPortalService.getMySignature());
    }

    // Get list of lab test requests by status
    @GetMapping("/requests")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<List<LabRequestItemDto>> getRequests(@RequestParam(required = false) String status) {
        return ResponseEntity.ok(labPortalService.getLabRequests(status));
    }

    // Get detailed info for a test request
    @GetMapping("/requests/{id}")
    @Auditable(action = "VIEW", module = "Laboratory")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabRequestItemDto> getRequestDetails(@PathVariable Long id) {
        return ResponseEntity.ok(labPortalService.getRequestItemDetails(id));
    }

    // Assign a test request to current technician
    @PostMapping("/requests/{id}/take")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabRequestItemDto> takeTest(@PathVariable Long id) {
        return ResponseEntity.ok(labPortalService.takeTest(id));
    }

    // Record specimen collection for a test
    @PostMapping("/requests/{id}/collect-sample")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabRequestItemDto> collectSample(@PathVariable Long id) {
        return ResponseEntity.ok(labPortalService.collectSample(id));
    }

    // Mark sample as sent for analysis
    @PostMapping("/requests/{id}/send-to-machine")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabRequestItemDto> sendToMachine(@PathVariable Long id) {
        return ResponseEntity.ok(labPortalService.sendToMachine(id));
    }

    // Submit final test results for peer validation (no PDF yet)
    @PostMapping("/requests/{id}/submit-result")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabResultSubmissionResponseDto> submitResult(
            @PathVariable Long id,
            @RequestPart(value = "result", required = false) LabResultSubmissionDto submission,
            @RequestPart(value = "file", required = false) MultipartFile file) {
        return ResponseEntity.ok(labPortalService.submitResult(id, submission, file));
    }

    // Save current form state as draft (no PDF, no status change)
    @PostMapping("/requests/{id}/save-draft")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabResultSubmissionResponseDto> saveDraft(
            @PathVariable Long id,
            @RequestPart(value = "result", required = false) String resultJson,
            @RequestPart(value = "file", required = false) MultipartFile file) throws Exception {
        LabResultSubmissionDto submission = resultJson != null
                ? new ObjectMapper().readValue(resultJson, LabResultSubmissionDto.class)
                : new LabResultSubmissionDto();
        return ResponseEntity.ok(labPortalService.saveDraft(id, submission, file));
    }

    // Get existing draft for this item (to pre-populate form)
    @GetMapping("/requests/{id}/draft")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<?> getDraft(@PathVariable Long id) {
        Object draft = labPortalService.getDraft(id);
        if (draft == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(draft);
    }

    // Get saved result for an item regardless of status (used by validator)
    @GetMapping("/requests/{id}/result")
    @Auditable(action = "VIEW", module = "Laboratory")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<?> getResultByItem(@PathVariable Long id) {
        return ResponseEntity.ok(labPortalService.getResultByItemId(id));
    }

    // Get list of tests pending peer validation (not submitted by current user)
    @GetMapping("/pending-validation")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<List<LabRequestItemDto>> getPendingValidation() {
        return ResponseEntity.ok(labPortalService.getTestsPendingValidation());
    }

    // Validate and release a result (generates PDF + sends email)
    @PostMapping("/requests/{id}/validate-release")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabResultSubmissionResponseDto> validateAndRelease(
            @PathVariable Long id,
            @RequestParam(value = "notes", required = false) String validatorNotes) {
        return ResponseEntity.ok(labPortalService.validateAndRelease(id, validatorNotes));
    }

    // Return a result to DRAFT for correction
    @PostMapping("/requests/{id}/return-correction")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabResultSubmissionResponseDto> returnForCorrection(
            @PathVariable Long id,
            @RequestParam(value = "notes", required = false) String notes) {
        return ResponseEntity.ok(labPortalService.returnForCorrection(id, notes));
    }

    // Get list of tests currently being processed
    @GetMapping("/my-active-tests")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<List<ActiveTestDto>> getMyActiveTests() {
        return ResponseEntity.ok(labPortalService.getMyActiveTests());
    }

    // Fetch dashboard summary statistics
    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyRole('LAB_TECHNICIAN','ADMIN')")
    public ResponseEntity<LabDashboardResponseDto> getDashboard() {
        return ResponseEntity.ok(labPortalService.getDashboardStats());
    }

    // Get list of tests for availability management
    @GetMapping("/availability")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<List<LabAvailabilityDto>> getAvailability() {
        return ResponseEntity.ok(labPortalService.getTestsForAvailability());
    }

    // Enable or disable a lab test service
    @PatchMapping("/availability/{id}/toggle")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabAvailabilityDto> toggleAvailability(@PathVariable Long id) {
        return ResponseEntity.ok(labPortalService.toggleTestStatus(id));
    }

    // Get data entry template for a test type
    @GetMapping("/requests/{itemId}/result-template")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabResultTemplateDto> getResultTemplate(@PathVariable Long itemId) {
        return ResponseEntity.ok(labPortalService.getResultTemplate(itemId));
    }

    // Download or view a generated lab report pdf (also serves signatures via /reports/file/signatures/...)
    @GetMapping("/reports/file/**")
    public ResponseEntity<Resource> getReportFile(HttpServletRequest request) {
        String rawPath = request.getRequestURI().split("/reports/file/")[1];
        String path;
        try {
            path = java.net.URLDecoder.decode(rawPath, java.nio.charset.StandardCharsets.UTF_8);
        } catch (Exception e) {
            path = rawPath;
        }
        try {
            // Handle signatures path vs lab-reports path
            Path filePath;
            if (path.startsWith("signatures/")) {
                // Try new absolute path first, then legacy relative "uploads/" path
                filePath = Paths.get(baseUploadDir).resolve(path);
                if (!java.nio.file.Files.exists(filePath)) {
                    filePath = Paths.get("uploads").resolve(path);
                }
            } else {
                // Try lab-reports first (for generated PDFs)
                filePath = Paths.get(baseUploadDir).resolve("lab-reports").resolve(path);
                if (!java.nio.file.Files.exists(filePath)) {
                    // Fallback to new lab directory
                    filePath = Paths.get(baseUploadDir).resolve("lab").resolve(path);
                }
                if (!java.nio.file.Files.exists(filePath)) {
                    // Legacy fallback: old relative uploads/lab/ path
                    filePath = Paths.get("uploads").resolve("lab").resolve(path);
                }
                if (!java.nio.file.Files.exists(filePath)) {
                    // Legacy fallback: old relative uploads/lab-reports/ path
                    filePath = Paths.get("uploads").resolve("lab-reports").resolve(path);
                }
            }
            Resource resource = new UrlResource(filePath.toUri());

            if (resource.exists() && resource.isReadable()) {
                String lowerPath = path.toLowerCase();
                String contentType;
                if (lowerPath.endsWith(".pdf")) {
                    contentType = MediaType.APPLICATION_PDF_VALUE;
                } else if (lowerPath.endsWith(".jpg") || lowerPath.endsWith(".jpeg")) {
                    contentType = MediaType.IMAGE_JPEG_VALUE;
                } else if (lowerPath.endsWith(".png")) {
                    contentType = MediaType.IMAGE_PNG_VALUE;
                } else {
                    contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;
                }
                return ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(contentType))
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

    // Fetch report metadata for a specific test
    @GetMapping("/reports/item/{requestItemId}")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<LabReportPdf> getReportByItem(@PathVariable Long requestItemId) {
        return pdfRepository.findByRequestItemId(requestItemId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Create a pdf version of inventory reports
    @PostMapping("/inventory/generate-pdf")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<Map<String, String>> generateInventoryPdf(@RequestBody LabInventoryPdfRequest request) {
        try {
            String pdfUrl = inventoryPdfService.generateInventoryPdf(request);
            return ResponseEntity.ok(Map.of("pdfUrl", pdfUrl));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // Download generated inventory report pdf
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

    // Search and filter history of lab reports
    @GetMapping("/my-reports")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<List<LabReportPdf>> getMyReports(
            @RequestParam(required = false) String patientCode,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(required = false) String testName) {
        return ResponseEntity.ok(labPortalService.getMyReports(patientCode, fromDate, toDate, testName));
    }

    // Get previous test results for a patient + test code — powers the History panel in Result Entry
    @GetMapping("/patient/{patientCode}/test-history")
    @Auditable(action = "VIEW", module = "Laboratory")
    @PreAuthorize("hasRole('LAB_TECHNICIAN')")
    public ResponseEntity<List<LabTestHistoryDto>> getTestHistory(
            @PathVariable String patientCode,
            @RequestParam String testCode) {
        return ResponseEntity.ok(labPortalService.getTestHistory(patientCode, testCode));
    }
}
