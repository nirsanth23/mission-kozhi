package com.hms.Backend.admin.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

@Data
public class CreateInsuranceClaimRequestDto {
    private Long invoiceId;

    @NotBlank(message = "Patient ID is required")
    private String patientId;

    @NotBlank(message = "Patient Name is required")
    private String patientName;

    @NotBlank(message = "Provider Name is required")
    private String providerName;

    @NotBlank(message = "Policy Number is required")
    private String policyNumber;

    private String coverageDetails;
    private LocalDate policyValidFrom;
    private LocalDate policyValidTo;
    
    @Positive(message = "Coverage limit must be positive")
    private BigDecimal coverageLimit;

    @NotNull(message = "Claimed amount is required")
    @Positive(message = "Claimed amount must be greater than zero")
    private BigDecimal claimedAmount;

    private boolean submitImmediately;
}
