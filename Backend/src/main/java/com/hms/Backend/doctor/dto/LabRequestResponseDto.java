package com.hms.Backend.doctor.dto;

import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class LabRequestResponseDto {
    private Long id;
    private String patientId;
    private String patientName;
    private String doctorId; // Renamed to String to match doctorCode/Username
    private String doctorName;
    private String status;
    private String notes;
    private LocalDateTime createdAt;
    private Long visitId;
    private List<LabRequestItemResponseDto> items;
    private Integer itemCount;
}
