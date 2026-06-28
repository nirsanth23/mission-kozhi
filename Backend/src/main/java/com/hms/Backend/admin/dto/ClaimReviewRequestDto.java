package com.hms.Backend.admin.dto;

import lombok.Data;
import java.math.BigDecimal;
import jakarta.validation.constraints.Positive;

@Data
public class ClaimReviewRequestDto {
    @Positive(message = "Approved amount must be positive if provided")
    private BigDecimal approvedAmount;
    
    private String rejectionReason;
    private String reviewNotes;
}
