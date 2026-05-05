package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

// Represents an entire order of lab tests for a specific patient.
@JsonPropertyOrder({"id", "doctorCode", "doctorName", "patientCode", "patientName", "status", "sentToLabAt", "updatedAt", "clientRequestId", "notes", "items"})
@Data
public class DoctorLabRequestDto {

    private Long id;
    private String doctorCode;
    private String doctorName;
    private String patientCode;
    private String patientName;
    private String status;
    private LocalDateTime sentToLabAt;
    private LocalDateTime updatedAt;
    private String clientRequestId;
    private String notes;
    private List<DoctorLabRequestItemDto> items = new ArrayList<>();





























}
