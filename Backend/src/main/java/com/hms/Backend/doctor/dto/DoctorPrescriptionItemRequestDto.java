package com.hms.Backend.doctor.dto;

import lombok.Data;

// Details sent by the doctor for prescribing a specific medicine.
@Data
public class DoctorPrescriptionItemRequestDto {

    private String medicineCode;
    private String medicineName;
    private String quantity;
    private String mealTime;
    private String morningDose;
    private String afternoonDose;
    private String nightDose;
    private String duration;
    private String specialInstructions;

    public DoctorPrescriptionItemRequestDto() {
    }



















}
