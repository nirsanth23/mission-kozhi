package com.hms.Backend.doctor.dto;

import lombok.Data;

@Data
public class DoctorPrescriptionItemRequestDto {

    private String medicineCode;
    private String medicineName;
    private String quantity;
    private String mealTime;
    private String morningDose;
    private String afternoonDose;
    private String nightDose;

    public DoctorPrescriptionItemRequestDto() {
    }



















}
