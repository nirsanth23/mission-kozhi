package com.hms.Backend.lab.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class LabRequestItemDto {
    private Long itemId;
    private Long requestId;
    private String patientId;
    private String patientName;
    private String patientPhone;
    private String patientGender;
    private Integer patientAge;
    private String testName;
    private String testCode;
    private String sampleType;
    private String resultType;
    private String doctorName;
    private String doctorCode;
    private String doctorPhone;
    private String doctorEmail;
    private String doctorProfilePic;
    private String doctorSpecialization;
    private LocalDateTime orderedAt;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;

    private String status;
    private String assignedTo;
    private String assignedToName;
    private boolean isAvailable;
    private String barcode;
    private String barcodeNumber;
    private String notes;
    private String resultStatus;

    // Populated for pending validation list
    private String submittedBy;
    private LocalDateTime submittedAt;
    private LocalDateTime collectedAt;

    private String priority;
}
