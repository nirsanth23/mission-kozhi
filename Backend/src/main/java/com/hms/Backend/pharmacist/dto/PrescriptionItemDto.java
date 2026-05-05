package com.hms.Backend.pharmacist.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class PrescriptionItemDto {
    private Long id;
    private String medicineCode;
    private String medicineName;
    private String quantity;
    private String mealTime;
    private String morningDose;
    private String afternoonDose;
    private String nightDose;
}