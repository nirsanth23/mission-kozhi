package com.hms.Backend.lab.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ActiveTestDto {
    private Long itemId;
    private String testName;
    private String patientName;
    private String status;
    private boolean sampleCollected;
    private boolean sentToMachine;
    private boolean resultsEntered;
    private String barcodeNumber;
}
