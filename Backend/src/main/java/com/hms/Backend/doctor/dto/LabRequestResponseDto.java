package com.hms.Backend.doctor.dto;

import com.hms.Backend.doctor.model.enums.LabRequestStatus;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class LabRequestResponseDto {
    private Long id;
    private String patientId;
    private String patientName;
    private Long doctorId;
    private String doctorName;
    private LabRequestStatus status;
    private String notes;
    private LocalDateTime createdAt;
    private List<LabRequestItemResponseDto> items;
    private Integer itemCount;
}
