package com.hms.Backend.patient_portal.dto;

import lombok.Data;

// Request body for Method 1: patient self-registers at /patient/register
@Data
public class PatientSelfRegisterRequestDto {
    private String fullName;
    private String nic;
    private String email;
    private String phone;
    private String dob;       // ISO date string e.g. "1990-05-14" — used to calculate age
    private String gender;
    private String address;
    private String password;
}
