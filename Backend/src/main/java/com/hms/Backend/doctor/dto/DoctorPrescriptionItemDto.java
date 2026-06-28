package com.hms.Backend.doctor.dto;

import lombok.Data;

// Represents a single medication listed on a prescription.
@Data
public class DoctorPrescriptionItemDto {

    private Long id;
    private String medicineCode;
    private String medicineName;
    private String quantity;
    private String mealTime;
    private String morningDose;
    private String afternoonDose;
    private String nightDose;
    private String duration;
    private String specialInstructions;

    public DoctorPrescriptionItemDto() {
    }





















}
