package com.hms.Backend.admin.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class AdminTransactionDto {
    private Long id;
    private String transactionId;
    private Long invoiceId;
    private String paymentName;
    private String serviceDescription;
    private Double amount;
    private String method;
    private String type;
    private String refundReason;
    private String status;
    private LocalDateTime transactionDate;
}
