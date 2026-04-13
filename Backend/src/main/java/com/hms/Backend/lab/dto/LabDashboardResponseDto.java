package com.hms.Backend.lab.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class LabDashboardResponseDto {
    private long pendingTests;
    private long myInProgress;
    private long mySampleCollected;
    private long myProcessing;
    private long myCompleted;
}
