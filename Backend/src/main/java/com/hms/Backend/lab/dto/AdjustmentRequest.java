package com.hms.Backend.lab.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class AdjustmentRequest {
    @NotNull(message = "New quantity is required")
    @PositiveOrZero(message = "New quantity cannot be negative")
    private BigDecimal newQuantity;

    @NotBlank(message = "Reason is required")
    private String reason;
}
