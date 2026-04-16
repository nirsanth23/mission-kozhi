package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_lab_result")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class NurseLabResult {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer labResultId;
    
    @Column(nullable = false)
    private Integer labRequestId;
    
    @Column(nullable = false)
    private String patientId;
    
    @Column(nullable = false, length = 100)
    private String testName;
    
    @Column(length = 50)
    private String resultValue;
    
    @Column(length = 50)
    private String unit;
    
    @Column(length = 50)
    private String referenceRange;
    
    @Column(length = 50)
    private String resultStatus; // Normal, Abnormal, Critical
    
    @Column(nullable = false, columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime resultDate;
    
    @Column(nullable = false)
    private Integer confirmedByLabTechId;
    
    @Column(length = 500)
    private String interpretation;
    
    @Column(length = 500)
    private String notes;
    
    @Column(columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime updatedAt;
}
