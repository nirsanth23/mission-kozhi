package com.hms.Backend.patient_portal.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

// Response body for POST /api/patient-portal/login
// Matches the hms_session format stored in localStorage/sessionStorage on the frontend.
@Data
@AllArgsConstructor
public class PatientPortalLoginResponseDto {
    private String token;
    private String role;       // Always "PATIENT"
    private String fullName;
    private String email;
    private String patientId;
    private String profilePic;
}
