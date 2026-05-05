package com.hms.Backend.pharmacist.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class PrescriptionDto {
    private Long id;
    private String doctorCode;
    private String doctorName;
    private String patientCode;
    private String patientName;
    private Integer patientAge;
    private String status;
    private String notes;
    private BigDecimal billedAmount;
    private LocalDateTime sentToPharmacyAt;
    private LocalDateTime updatedAt;
    private List<PrescriptionItemDto> items;
}