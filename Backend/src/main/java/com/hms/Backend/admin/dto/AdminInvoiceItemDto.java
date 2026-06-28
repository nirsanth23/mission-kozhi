package com.hms.Backend.admin.dto;

import lombok.Data;
import java.math.BigDecimal;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;

@Data
public class AdminInvoiceItemDto {
    private Long id;
    
    @NotBlank
    private String itemName;
    
    private String serviceType;
    private String description;
    
    @NotNull
    @Min(1)
    private Integer quantity;
    
    @NotNull
    private BigDecimal unitPrice;
    
    private BigDecimal totalPrice;
    private String serviceReferenceId;
}
