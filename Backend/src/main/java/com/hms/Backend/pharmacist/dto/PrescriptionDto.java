package com.hms.Backend.pharmacist.dto;

import lombok.Data;

import java.time.LocalDateTime;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class PrescriptionDto {
    private Long id;
    private String doctorCode;
    private String doctorName;
    private String patientCode;
    private String patientName;
    private Integer patientAge;
    private String allergies;
    private String status;
    private String priority;
    private String notes;
    private BigDecimal billedAmount;
    private String paymentMethod;
    private LocalDateTime sentToPharmacyAt;
    private LocalDateTime updatedAt;
    private List<PrescriptionItemDto> items;

    private String patientPhone;
    private String patientGender;
    private String doctorPhone;
    private String doctorSpecialization;
    private String doctorQualifications;























}