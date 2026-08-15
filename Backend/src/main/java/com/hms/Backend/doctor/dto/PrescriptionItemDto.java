package com.hms.Backend.doctor.dto;

import lombok.Data;

@Data
public class PrescriptionItemDto {
    private String medicineName;
    private String quantity;
    private String mealTime;
    private String morningDose;
    private String afternoonDose;
    private String nightDose;
    private String duration;
    private String specialInstructions;
}
