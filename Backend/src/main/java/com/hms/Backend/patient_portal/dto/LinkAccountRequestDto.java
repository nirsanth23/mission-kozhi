package com.hms.Backend.patient_portal.dto;

import lombok.Data;

// Request body for POST /api/patient-portal/link-account (Method 3)
// Patient provides these to match their existing hospital record.
@Data
public class LinkAccountRequestDto {
    private String fullName;
    private String phone;
    private String email;   // The new email to associate with the portal account
}
