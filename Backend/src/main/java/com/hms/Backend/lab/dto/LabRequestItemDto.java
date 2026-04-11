package com.hms.Backend.lab.dto;

import com.hms.Backend.doctor.model.enums.LabRequestItemStatus;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class LabRequestItemDto {
    private Long itemId;
    private Long requestId;
    private String patientId;
    private String testName;
    private String testCode;
    private String sampleType;
    private String resultType;
    private String patientName;
    private String doctorName;
    private LocalDateTime orderedAt;
    private LabRequestItemStatus status;
    private String assignedToName;
    private boolean isAvailable;
    private String barcode;
}
