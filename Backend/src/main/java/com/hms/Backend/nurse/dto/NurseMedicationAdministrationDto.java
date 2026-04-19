package com.hms.Backend.nurse.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class NurseMedicationAdministrationDto {
    
    private Integer medAdminId;
    private String patientId;
    private Integer medicationId;
    private String medicationName;
    private String dosage;
    private String route;
    private String reason;
    private LocalDateTime prescribedTime;
    private LocalDateTime administeredTime;
    private Integer administeredByNurseId;
    private String administrationStatus;
    private String notes;
    private String sideEffects;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
