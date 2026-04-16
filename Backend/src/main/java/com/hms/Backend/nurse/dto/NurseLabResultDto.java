package com.hms.Backend.nurse.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class NurseLabResultDto {
    
    private Integer labResultId;
    private Integer labRequestId;
    private String patientId;
    private String testName;
    private String resultValue;
    private String unit;
    private String referenceRange;
    private String resultStatus;
    private LocalDateTime resultDate;
    private Integer confirmedByLabTechId;
    private String interpretation;
    private String notes;
    private LocalDateTime updatedAt;
}
