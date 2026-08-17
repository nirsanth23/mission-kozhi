package com.hms.Backend.doctor.dto;

import lombok.Data;
import java.time.LocalDateTime;

// Holds the result and status of an individual lab test that was completed.
@Data
public class LabRequestItemResponseDto {
    private Long id;
    private String patientCode;
    private String patientName;
    private String testId; // Using String to match testCode if needed, or keeping it for backward compat
    private String testName;
    private String testCode;
    private String status;
    private Boolean emergency;
    private String assignedTo;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private String resultValue;
    private LabResultDto result;
    private String pdfUrl;
}
