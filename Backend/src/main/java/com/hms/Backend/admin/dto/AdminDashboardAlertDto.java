package com.hms.Backend.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminDashboardAlertDto {
    private Long id;
    private String title;
    private String message;
    private String severity; // "critical" or "warning"
    private boolean acknowledged;
    private String source; // "BLOOD_BANK", "INVENTORY", "LAB"
    private LocalDateTime createdAt;
}
