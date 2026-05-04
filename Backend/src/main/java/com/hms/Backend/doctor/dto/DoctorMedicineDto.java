package com.hms.Backend.doctor.dto;

import lombok.Data;

// General information about a medicine available in the hospital pharmacy.
@Data
public class DoctorMedicineDto {

    private Long id;
    private String code;
    private String name;
    private String unit;

    public DoctorMedicineDto() {
    }











}
