package com.hms.Backend.admin.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class InsuranceClaimDashboardDto {
    private long totalClaims;
    private long pendingClaims;
    private long underReviewClaims;
    private long approvedClaims;
    private long rejectedClaims;
    private long settledClaims;
    
    private BigDecimal totalClaimedAmount;
    private BigDecimal totalApprovedAmount;
    private BigDecimal totalRejectedAmount;
    
    private double approvalRate;
}
