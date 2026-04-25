package com.hms.Backend.lab.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabInventoryAlertDto {
    private Long id;
    private Long itemId;
    private String itemName;
    private String labCategory;
    private String alertType;
    private String alertMessage;
    private BigDecimal currentQuantity;
    private LocalDate expiryDate;
    private boolean isAcknowledged;
    private String acknowledgedBy;
    private LocalDateTime acknowledgedAt;
    private LocalDateTime createdAt;
}
