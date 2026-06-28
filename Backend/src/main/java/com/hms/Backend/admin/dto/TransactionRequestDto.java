package com.hms.Backend.admin.dto;

import lombok.Data;

@Data
public class TransactionRequestDto {
    private String paymentName;
    private String serviceDescription;
    private java.math.BigDecimal amount;
    private String method; // Insurance, Direct Transfer, Cash, Card
}
