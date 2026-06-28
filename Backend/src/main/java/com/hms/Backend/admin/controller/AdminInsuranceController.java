package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.*;
import com.hms.Backend.admin.enums.ClaimStatus;
import com.hms.Backend.admin.service.AdminInsuranceService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/admin/insurance-claims")
public class AdminInsuranceController {

    private final AdminInsuranceService insuranceService;

    public AdminInsuranceController(AdminInsuranceService insuranceService) {
        this.insuranceService = insuranceService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<InsuranceClaimDashboardDto> getDashboardStats() {
        return ResponseEntity.ok(insuranceService.getDashboardStats());
    }

    @GetMapping("/claims")
    public ResponseEntity<Page<AdminInsuranceClaimDto>> getClaims(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) ClaimStatus status,
            @RequestParam(required = false) String provider,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime toDate) {
            
        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(insuranceService.getClaims(search, status, provider, fromDate, toDate, pageRequest));
    }

    @PostMapping("/claims")
    public ResponseEntity<AdminInsuranceClaimDto> createClaim(@Valid @RequestBody CreateInsuranceClaimRequestDto req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(insuranceService.createClaim(req));
    }

    @GetMapping("/claims/{id}")
    public ResponseEntity<AdminInsuranceClaimDto> getClaim(@PathVariable Long id) {
        return ResponseEntity.ok(insuranceService.getClaim(id));
    }

    @PutMapping("/claims/{id}/submit")
    public ResponseEntity<AdminInsuranceClaimDto> submitClaim(@PathVariable Long id) {
        return ResponseEntity.ok(insuranceService.submitClaim(id));
    }

    @PutMapping("/claims/{id}/review")
    public ResponseEntity<AdminInsuranceClaimDto> reviewClaim(
            @PathVariable Long id, 
            @Valid @RequestBody ClaimReviewRequestDto req) {
        return ResponseEntity.ok(insuranceService.reviewClaim(id, req));
    }

    @PutMapping("/claims/{id}/approve")
    public ResponseEntity<AdminInsuranceClaimDto> approveClaim(
            @PathVariable Long id, 
            @Valid @RequestBody ClaimReviewRequestDto req) {
        return ResponseEntity.ok(insuranceService.approveClaim(id, req));
    }

    @PutMapping("/claims/{id}/reject")
    public ResponseEntity<AdminInsuranceClaimDto> rejectClaim(
            @PathVariable Long id, 
            @Valid @RequestBody ClaimReviewRequestDto req) {
        return ResponseEntity.ok(insuranceService.rejectClaim(id, req));
    }

    @PutMapping("/claims/{id}/settle")
    public ResponseEntity<AdminInsuranceClaimDto> settleClaim(@PathVariable Long id) {
        return ResponseEntity.ok(insuranceService.settleClaim(id));
    }

    @PutMapping("/claims/{id}/cancel")
    public ResponseEntity<AdminInsuranceClaimDto> cancelClaim(@PathVariable Long id) {
        return ResponseEntity.ok(insuranceService.cancelClaim(id));
    }

    @PostMapping("/eligibility/validate")
    public ResponseEntity<InsuranceEligibilityResponseDto> validateEligibility(
            @Valid @RequestBody InsuranceEligibilityRequestDto req) {
        return ResponseEntity.ok(insuranceService.validateEligibility(req));
    }
}
