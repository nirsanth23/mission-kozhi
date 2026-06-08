package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.time.LocalDateTime;

// Summary of all medications prescribed during a specific visit.
@Data
public class DoctorVisitPrescriptionSummaryDto {

    private Long id;
    private String status;
    private String notes;
    private String priority;
    private LocalDateTime createdAt;
    private Integer itemCount;
    private java.util.List<DoctorVisitPrescriptionItemDto> items;
















}
