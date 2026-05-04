package com.hms.Backend.doctor.dto;

import lombok.Data;

// Holds information about a patient currently admitted to an inpatient ward.
@Data
public class DoctorWardPatientDto {

    private Long id;
    private String patientId;
    private String patientName;
    private String ward;
    private String wardCategory;
    private String room;
    private String diagnosis;
    private String admissionDate;
    private String status;
























}