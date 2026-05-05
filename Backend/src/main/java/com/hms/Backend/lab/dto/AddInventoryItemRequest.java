package com.hms.Backend.lab.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class AddInventoryItemRequest {
    @NotBlank(message = "Item name is required")
    private String itemName;

    @NotBlank(message = "Lab category is required")
    private String labCategory;

    @NotBlank(message = "Unit is required")
    private String unit;

    @PositiveOrZero(message = "Initial quantity cannot be negative")
    private BigDecimal initialQuantity;

    @NotNull(message = "Minimum threshold is required")
    @PositiveOrZero(message = "Minimum threshold cannot be negative")
    private BigDecimal minimumThreshold;

    private BigDecimal reorderQuantity;
    private LocalDate expiryDate;
    private String supplierName;
    private String batchNumber;
    private BigDecimal unitCost;
    private String notes;
}
