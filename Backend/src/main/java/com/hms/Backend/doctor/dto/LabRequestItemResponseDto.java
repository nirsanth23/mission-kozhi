package com.hms.Backend.doctor.dto;

import com.hms.Backend.doctor.model.enums.LabRequestItemStatus;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class LabRequestItemResponseDto {
    private Long id;
    private Long testId;
    private String testName;
    private String testCode;
    private LabRequestItemStatus status;
    private String assignedTo;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private String resultValue;
}
