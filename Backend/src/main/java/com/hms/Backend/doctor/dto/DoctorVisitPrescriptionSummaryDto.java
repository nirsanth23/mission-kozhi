package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class DoctorVisitPrescriptionSummaryDto {

    private Long id;
    private String status;
    private String notes;
    private LocalDateTime createdAt;
    private Integer itemCount;
    private java.util.List<DoctorVisitPrescriptionItemDto> items;
















}
