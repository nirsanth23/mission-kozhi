package com.hms.Backend.admin.dto;

import com.hms.Backend.admin.enums.ClaimStatus;
import com.hms.Backend.admin.enums.EligibilityStatus;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class AdminInsuranceClaimDto {
    private Long id;
    private String claimNumber;
    private Long invoiceId;
    private String patientName;
    private String patientId;
    private String providerName;
    private String policyNumber;
    
    private String coverageDetails;
    private LocalDate policyValidFrom;
    private LocalDate policyValidTo;
    private BigDecimal coverageLimit;

    private BigDecimal claimedAmount;
    private BigDecimal approvedAmount;
    private BigDecimal rejectedAmount;
    private BigDecimal patientPayableAmount;

    private ClaimStatus status;
    private EligibilityStatus eligibilityStatus;

    private String rejectionReason;
    private String reviewNotes;
    private String reviewedBy;

    private LocalDateTime submittedAt;
    private LocalDateTime reviewedAt;
    private LocalDateTime approvedAt;
    private LocalDateTime rejectedAt;
    private LocalDateTime settledAt;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Frontend Aliases to preserve UI compatibility
    private ClaimStatus claimStatus;
    private BigDecimal totalAmount;
    private BigDecimal insurancePayable;
    private BigDecimal patientPayable;
    private EligibilityStatus insuranceEligibleStatus;
    private String service; // Aliased from invoice if possible
}
