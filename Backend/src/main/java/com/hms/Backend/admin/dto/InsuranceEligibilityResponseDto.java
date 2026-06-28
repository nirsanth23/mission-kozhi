package com.hms.Backend.admin.dto;

import com.hms.Backend.admin.enums.EligibilityStatus;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class InsuranceEligibilityResponseDto {
    private EligibilityStatus status;
    private BigDecimal coverageLimit;
    private BigDecimal remainingCoverage;
    private String message;
}
