package com.hms.Backend.doctor.dto;

import lombok.Data;

// Summary of a medicine prescribed during a specific visit.
@Data
public class DoctorVisitPrescriptionItemDto {

    private String medicineCode;
    private String medicineName;
    private String quantity;
    private String mealTime;
    private String morningDose;
    private String afternoonDose;
    private String nightDose;
    private String specialInstructions;



















}
