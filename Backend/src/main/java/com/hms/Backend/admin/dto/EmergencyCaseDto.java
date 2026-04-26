package com.hms.Backend.admin.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class EmergencyCaseDto {
    private Long id;
    private String caseNumber;
    private String patientId;
    private String patientName;
    private Integer age;
    private String gender;
    private String condition;
    private LocalDateTime arrivalTime;
    private String status;
    private String contactNumber;
    private String emergencyType;
    private String notes;
}
