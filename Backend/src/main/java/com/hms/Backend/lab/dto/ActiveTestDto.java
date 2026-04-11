package com.hms.Backend.lab.dto;

import com.hms.Backend.doctor.model.enums.LabRequestItemStatus;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ActiveTestDto {
    private Long itemId;
    private String testName;
    private String patientName;
    private LabRequestItemStatus status;
    private boolean sampleCollected;
    private boolean sentToMachine;
    private boolean resultsEntered;
    private String barcodeNumber;
}
