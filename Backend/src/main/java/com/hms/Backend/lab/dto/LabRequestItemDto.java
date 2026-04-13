package com.hms.Backend.lab.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class LabRequestItemDto {
    private Long itemId;
    private Long requestId;
    private String patientId;
LabTech/Backend-Updated-6/Hari
    private String patientName;
    private String patientPhone;
    private String patientGender;
    private Integer patientAge;
 Development
    private String testName;
    private String testCode;
    private String sampleType;
    private String resultType;
 LabTech/Backend-Updated-6/Hari
    private String doctorName;
    private String doctorCode;
    private String doctorPhone;
    private String doctorEmail;
    private String doctorProfilePic;
    private String doctorSpecialization;
    private LocalDateTime orderedAt;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;

    private String patientName;
    private String doctorName;
    private LocalDateTime orderedAt;
Development
    private String status;
    private String assignedToName;
    private boolean isAvailable;
    private String barcode;
 LabTech/Backend-Updated-6/Hari
    private String notes;

 Development
}
