package com.hms.Backend.pharmacist.dto;

import lombok.Data;

@Data
public class PrescriptionItemDto {
    private Long id;
    private String medicineCode;
    private String medicineName;
    private String quantity;
    private String mealTime;
    private String morningDose;
    private String afternoonDose;
    private String nightDose;
    private java.math.BigDecimal unitPrice;
    private java.math.BigDecimal lineTotal;
    private String strength;
    private String dosageForm;
    private String expiryDate;
    private String duration;
    private String specialInstructions;
    private Integer availableStock;





















}