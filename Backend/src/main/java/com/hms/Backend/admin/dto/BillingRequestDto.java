package com.hms.Backend.admin.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class BillingRequestDto {
    private String insuranceProvider;
    private String policyNumber;
    
    // For discounts & adjustments
    private java.math.BigDecimal discountPercentage;
    private java.math.BigDecimal discountFixed;
    private String promotionalOffer;
    
    private java.math.BigDecimal waiverAmount;
    private String waiverReason;
    
    // Eligibility
    private String insuranceEligibleStatus; // Eligible, Not Eligible, Needs Review
}
