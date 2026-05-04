package com.hms.Backend.doctor.dto;

import lombok.Data;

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

    public DoctorPrescriptionItemDto() {
    }





















}
