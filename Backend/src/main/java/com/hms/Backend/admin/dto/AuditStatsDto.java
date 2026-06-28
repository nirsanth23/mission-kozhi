package com.hms.Backend.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AuditStatsDto {
    private long totalToday;
    private double securityScore;
    private int retentionDays;
    private long alertCount;
}
