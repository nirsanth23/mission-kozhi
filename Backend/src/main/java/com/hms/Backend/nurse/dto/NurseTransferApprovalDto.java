package com.hms.Backend.nurse.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class NurseTransferApprovalDto {
    
    private Integer transferApprovalId;
    private Integer transferId;
    private String patientId;
    private Integer requestedByNurseId;
    private Integer approvalDoctorId;
    private String approvalStatus;
    private LocalDateTime requestedAt;
    private LocalDateTime approvedAt;
    private String rejectionReason;
    private String doctorComments;
    private String transferReason;
    private LocalDateTime completedAt;
    private String completionStatus;
    private LocalDateTime updatedAt;
}
