package com.hms.Backend.admin.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class AdminInvoiceDto {
    private Long id;
    private String invoiceNumber;
    private String patientName;
    private String patientId;
    private Double subtotalAmount;
    private Double taxAmount;
    private Double totalAmount;
    private Double discountPercentage;
    private Double discountFixed;
    private Double discountAmount;
    private String promotionalOffer;
    private Double waiverAmount;
    private String waiverReason;
    private String insuranceProvider;
    private String policyNumber;
    private String insuranceEligibleStatus;
    private Double insuranceCoveragePercentage;
    private Double insuranceCoveredAmount;
    private Double patientPayableAmount;
    private Double netAmount;
    
    private Double amountPaid;
    private Double amountRefunded;
    private Double balanceDue;
    
    private String status;
    private Integer overdueDays;
    private LocalDateTime dueDate;
    
    private LocalDateTime lockedAt;
    private LocalDateTime paidAt;
    private LocalDateTime cancelledAt;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private java.util.List<AdminInvoiceItemDto> items;
    private java.util.List<AdminTransactionDto> transactions;
}
