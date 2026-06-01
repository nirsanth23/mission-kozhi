package com.hms.Backend.lab.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabInventoryPdfRequest {
    private String reportType; // CONSUMPTION, LOW_STOCK, EXPIRY
    private String technicianName;
    private LocalDate fromDate;
    private LocalDate toDate;
    private String labCategory;
    
    // For Consumption Report
    private List<ConsumptionReportDto.ItemConsumptionDto> consumptionItems;
    
    // For Low Stock Report
    private List<LabInventoryItemDto> lowStockItems;
    
    // For Expiry Report
    private List<LabInventoryItemDto> expiryItems;
}
