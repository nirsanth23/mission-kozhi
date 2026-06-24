package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

// Represents a completed medical prescription for a patient.
@JsonPropertyOrder({"id", "doctorCode", "doctorName", "patientCode", "patientName", "status", "priority", "sentToPharmacyAt", "updatedAt", "clientRequestId", "notes", "items"})
@Data
public class DoctorPrescriptionDto {

    private Long id;
    private String doctorCode;
    private String doctorName;
    private String patientCode;
    private String patientName;
    private String status;
    private String priority;
    private LocalDateTime sentToPharmacyAt;
    private LocalDateTime updatedAt;
    private String clientRequestId;
    private String notes;
    private Long visitId;
    private List<DoctorPrescriptionItemDto> items = new ArrayList<>();

    public DoctorPrescriptionDto() {
    }
































}
