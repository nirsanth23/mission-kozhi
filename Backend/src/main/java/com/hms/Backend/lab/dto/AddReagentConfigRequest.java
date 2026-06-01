package com.hms.Backend.lab.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class AddReagentConfigRequest {
    @NotBlank(message = "Test code is required")
    private String testCode;

    @NotBlank(message = "Test name is required")
    private String testName;

    @NotNull(message = "Item ID is required")
    private Long itemId;

    @NotNull(message = "Quantity per test is required")
    @Positive(message = "Quantity must be positive")
    private BigDecimal quantityPerTest;
}
