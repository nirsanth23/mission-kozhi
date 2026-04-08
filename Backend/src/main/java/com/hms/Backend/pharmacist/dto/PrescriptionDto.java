package com.hms.Backend.pharmacist.dto;

import java.time.LocalDateTime;
import java.util.List;

public class PrescriptionDto {
    private Long id;
    private String doctorCode;
    private String doctorName;
    private String patientCode;
    private String patientName;
    private String status;
    private String notes;
    private LocalDateTime sentToPharmacyAt;
    private LocalDateTime updatedAt;
    private List<PrescriptionItemDto> items;

    // getters and setters...
}