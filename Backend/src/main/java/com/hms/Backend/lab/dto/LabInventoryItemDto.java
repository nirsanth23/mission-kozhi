package com.hms.Backend.lab.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabInventoryItemDto {
    private Long id;
    private String itemName;
    private String itemCode;
    private String labCategory;
    private String unit;
    private BigDecimal currentQuantity;
    private BigDecimal minimumThreshold;
    private BigDecimal reorderQuantity;
    private LocalDate expiryDate;
    private String supplierName;
    private String batchNumber;
    private BigDecimal unitCost;
    private String status;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String createdBy;
}
