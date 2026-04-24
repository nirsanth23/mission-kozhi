package com.hms.Backend.lab.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConsumptionReportDto {
    private String labCategory;
    private LocalDate fromDate;
    private LocalDate toDate;
    private long totalDeductions;
    private String debugInfo;
    private List<ItemConsumptionDto> items;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ItemConsumptionDto {
        private String itemName;
        private String unit;
        private BigDecimal openingQuantity;
        private BigDecimal addedQuantity;
        private BigDecimal consumedQuantity;
        private BigDecimal wastageQuantity;
        private BigDecimal closingQuantity;
        private BigDecimal totalQuantityUsed; // Deprecated but kept for compatibility
        private List<UsageByTestDto> usageByTest;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UsageByTestDto {
        private String testCode;
        private String testName;
        private long deductionCount;
        private BigDecimal totalQuantity;
    }
}
