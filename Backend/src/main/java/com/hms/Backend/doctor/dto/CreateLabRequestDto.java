package com.hms.Backend.doctor.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.util.List;

// Data structure sent by the frontend to request new lab tests.
@Data
public class CreateLabRequestDto {
    
    @NotEmpty(message = "Patient ID (Reg No) is required")
    private String patientId;
    
    private String notes;
    
    @NotEmpty(message = "At least one test must be selected")
    private List<Long> testIds;
    
    private String clientRequestId;
}
