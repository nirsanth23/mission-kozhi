package com.hms.Backend.lab.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class ActiveTestDto {
    private Long itemId;
    private String testName;
    private String patientName;
    private String patientId;
    private Integer patientAge;
    private String patientGender;
    private String patientPhone;
    private String status;
    private boolean sampleCollected;
    private boolean sentToMachine;
    private boolean resultsEntered;
    private String barcodeNumber;
    private String barcode;
    private String sampleType;
    private String doctorName;
    private LocalDateTime collectedAt;
    private String priority;
    private String visitType;
}
