package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_transfer_approval")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class NurseTransferApproval {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer transferApprovalId;
    
    @Column(nullable = false)
    private Integer transferId;  // Reference to NurseTransfer
    
    @Column(nullable = false)
    private String patientId;
    
    @Column(nullable = false)
    private Integer requestedByNurseId;
    
    @Column(nullable = false)
    private Integer approvalDoctorId;
    
    @Column(length = 50)
    private String approvalStatus;  // "Pending", "Approved", "Rejected"
    
    @Column(nullable = false, columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime requestedAt;
    
    @Column
    private LocalDateTime approvedAt;
    
    @Column(length = 500)
    private String rejectionReason;
    
    @Column(length = 500)
    private String doctorComments;
    
    @Column(length = 500)
    private String transferReason;
    
    @Column
    private LocalDateTime completedAt;
    
    @Column(length = 50)
    private String completionStatus;  // "Completed", "Cancelled"
    
    @Column(columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime updatedAt;
}
