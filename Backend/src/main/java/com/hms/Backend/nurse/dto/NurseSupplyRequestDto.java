package com.hms.Backend.nurse.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class NurseSupplyRequestDto {
    private Long id;
    private Long itemId;
    private String itemName;
    private Integer requestedQuantity;
    private String reason;
    private String priority;
    private String requesterNurseId;
    private String requesterName;
    private String requesterRole;
    private String wardCode;
    private LocalDateTime requestedAt;
    private String status;
    private String pharmacistRemarks;
    private Integer approvedQuantity;
    private Integer issuedQuantity;
    private String processedBy;
    private LocalDateTime processedAt;
}
