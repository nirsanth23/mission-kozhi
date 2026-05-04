package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.time.LocalDateTime;

// Summary of all lab tests ordered during a specific visit.
@Data
public class DoctorVisitLabRequestSummaryDto {

    private Long id;
    private String status;
    private String notes;
    private LocalDateTime createdAt;
    private Integer itemCount;
    private java.util.List<DoctorVisitLabRequestItemDto> items;
















}
