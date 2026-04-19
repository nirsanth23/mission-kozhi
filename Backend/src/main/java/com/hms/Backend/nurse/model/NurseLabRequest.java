package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_lab_request")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class NurseLabRequest {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer labRequestId;
    
    @Column(nullable = false)
    private String patientId;
    
    @Column(nullable = false)
    private Integer requestedByNurseId;
    
    @Column(nullable = false)
    private Integer doctorId;
    
    @Column(nullable = false, length = 100)
    private String testName;
    
    @Column(length = 500)
    private String testDescription;
    
    @Column(length = 500)
    private String clinicalIndication;
    
    @Column(length = 50)
    private String urgency; // Normal, Urgent, STAT
    
    @Column(length = 50)
    private String status; // Pending, Approved, In Progress, Completed, Cancelled
    
    @Column(nullable = false, columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime requestedAt;
    
    @Column
    private LocalDateTime approvedAt;
    
    @Column
    private LocalDateTime completedAt;
    
    @Column(length = 500)
    private String notes;
    
    @Column(columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime updatedAt;
}
