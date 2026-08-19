package com.hms.Backend.admin.dto;

import lombok.Data;
import java.util.List;

@Data
public class AdminBillingDashboardDto {
    private Double dailyCollections;
    private Long insuranceClaimsCount;
    private Long outstandingInvoicesCount;
    
    @Data
    public static class RevenuePoint {
        private String month; // e.g., "Jan 2024"
        private Double revenue;
    }
    
    private List<RevenuePoint> revenueTrends;
    private Double totalProcessedMonthlyRevenue;
    private Double pharmacyTodayRevenue;
    private Double pharmacyTotalRevenue;
    private Long pharmacyBilledCount;
    private Double outpatientTotalBilling;
    private Double outpatientConsultationBilling;
    private Double outpatientLabBilling;
    private Double outpatientExtraServicesBilling;
    private Double inpatientTotalBilling;
    private Double inpatientTodayBilling;
}
