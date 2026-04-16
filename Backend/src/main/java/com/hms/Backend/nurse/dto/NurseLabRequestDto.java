package com.hms.Backend.nurse.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class NurseLabRequestDto {
    
    private Integer labRequestId;
    private String patientId;
    private Integer requestedByNurseId;
    private Integer doctorId;
    private String testName;
    private String testDescription;
    private String clinicalIndication;
    private String urgency;
    private String status;
    private LocalDateTime requestedAt;
    private LocalDateTime approvedAt;
    private LocalDateTime completedAt;
    private String notes;
    private LocalDateTime updatedAt;
}
