package com.hms.Backend.admin.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class AdminReceiptDto {
    private String receiptNumber;
    private String invoiceNumber;
    private String patientName;
    private String patientId;
    private String serviceDescription;
    private Double amount;
    private String paymentMethod;
    private String transactionType;
    private String status;
    private String refundReason;
    private Double remainingBalance;
    private LocalDateTime transactionDate;
}
