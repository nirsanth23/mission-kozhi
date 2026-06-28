package com.hms.Backend.admin.dto;

import lombok.Data;

@Data
public class ClaimRequestDto {
    private String claimStatus; // Approved, Rejected
    private String rejectionReason;
}
