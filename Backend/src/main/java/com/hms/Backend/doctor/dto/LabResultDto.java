package com.hms.Backend.doctor.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class LabResultDto {
    private Long id;
    private Double valueNumber;
    private String unit;
    private String valueText;
    private String resultData;
    private String referenceFlags;
    private LocalDateTime submittedAt;
    private String submittedBy;
    private String overallComments;
    private String resultStatus;
    private String validatedBy;
    private LocalDateTime validatedAt;
    private String validationNotes;
}
