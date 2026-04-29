package com.hms.Backend.receptionist.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdatePaymentRequest {
    private Long id;
    private String type; // NURSE or LAB
    private BigDecimal amount;
    private String status;
}
