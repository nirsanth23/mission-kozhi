package com.hms.Backend.patient_portal.dto;

import lombok.Data;

// Request body for POST /api/patient-portal/set-password (Method 2)
// and POST /api/patient-portal/verify-and-set-password (Method 3)
@Data
public class SetPasswordRequestDto {
    private String token;
    private String password;
}
