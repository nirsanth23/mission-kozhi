package com.hms.Backend.patient_portal.dto;

import lombok.Data;

// Payload for an authenticated patient changing their own portal password.
// Unlike ResetPasswordRequestDto this carries no token — the patient is
// identified by their JWT, and the current password is the proof of ownership.
@Data
public class ChangePasswordRequestDto {
    private String currentPassword;
    private String newPassword;
}
