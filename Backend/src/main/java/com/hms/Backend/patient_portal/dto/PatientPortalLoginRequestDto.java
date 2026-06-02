package com.hms.Backend.patient_portal.dto;

import lombok.Data;

// Request body for POST /api/patient-portal/login
@Data
public class PatientPortalLoginRequestDto {
    private String email;
    private String password;
}
