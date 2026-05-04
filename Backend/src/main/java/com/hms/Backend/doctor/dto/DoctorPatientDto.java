package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.time.LocalDate;

@Data
public class DoctorPatientDto {

    private Long id;
    private String patientCode;
    private String name;
    private String nic;
    private String mobileNumber;
    private LocalDate dateOfBirth;
    private LocalDate admittedOn;
    private Integer appointments;
    private String wardNumber;

    public DoctorPatientDto() {
    }
























}