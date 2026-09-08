package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.InsuranceClaim;
import com.hms.Backend.receptionist.service.InsuranceClaimService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/receptionist/insurance-claims")
public class InsuranceClaimController {

    @Autowired
    private InsuranceClaimService insuranceClaimService;

    @GetMapping
    public ResponseEntity<List<InsuranceClaim>> getAllClaims() {
        return ResponseEntity.ok(insuranceClaimService.getAllClaims());
    }

    @PutMapping("/{claimId}")
    public ResponseEntity<?> updateClaim(@PathVariable String claimId, @RequestBody Map<String, Object> payload) {
        try {
            String status = (String) payload.get("claimStatus");
            BigDecimal approvedAmount = BigDecimal.ZERO;
            if (payload.get("approvedAmount") != null && !payload.get("approvedAmount").toString().isBlank()) {
                approvedAmount = new BigDecimal(payload.get("approvedAmount").toString());
            }
            InsuranceClaim updated = insuranceClaimService.updateClaim(claimId, status, approvedAmount);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
