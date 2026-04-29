package com.hms.Backend.lab.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class UpdateInventoryItemRequest {
    private String itemName;
    private BigDecimal minimumThreshold;
    private BigDecimal reorderQuantity;
    private LocalDate expiryDate;
    private String supplierName;
    private String notes;
}
