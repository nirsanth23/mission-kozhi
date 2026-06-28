package com.hms.Backend.admin.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.Valid;

@Data
public class CreateInvoiceRequestDto {
    @NotBlank(message = "Patient name is required")
    private String patientName;

    @NotBlank(message = "Patient ID is required")
    private String patientId;

    private BigDecimal discountPercentage = BigDecimal.ZERO;
    private BigDecimal discountFixed = BigDecimal.ZERO;
    private String promotionalOffer;
    
    private BigDecimal waiverAmount = BigDecimal.ZERO;
    private String waiverReason;

    private String insuranceProvider;
    private String policyNumber;
    private String insuranceEligibleStatus;
    
    @NotNull(message = "Due date is required")
    private LocalDateTime dueDate;

    @NotEmpty(message = "Invoice must contain at least one item")
    @Valid
    private List<AdminInvoiceItemDto> items;
}
