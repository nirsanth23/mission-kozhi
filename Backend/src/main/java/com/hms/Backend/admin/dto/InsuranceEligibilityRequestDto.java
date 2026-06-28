package com.hms.Backend.admin.dto;

import lombok.Data;
import jakarta.validation.constraints.NotBlank;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class InsuranceEligibilityRequestDto {
    @NotBlank(message = "Provider Name is required")
    private String providerName;

    @NotBlank(message = "Policy Number is required")
    private String policyNumber;

    private LocalDate policyValidFrom;
    private LocalDate policyValidTo;
    
    private BigDecimal coverageLimit;
}
