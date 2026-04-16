package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_medication_administration")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class NurseMedicationAdministration {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer medAdminId;
    
    @Column(nullable = false)
    private String patientId;
    
    @Column(nullable = false)
    private Integer medicationId;
    
    @Column(nullable = false, length = 100)
    private String medicationName;
    
    @Column(length = 50)
    private String dosage;
    
    @Column(length = 50)
    private String route; // Oral, IV, IM, Subcutaneous, etc.
    
    @Column(length = 500)
    private String reason;
    
    @Column(nullable = false)
    private LocalDateTime prescribedTime;
    
    @Column(nullable = false)
    private LocalDateTime administeredTime;
    
    @Column(nullable = false)
    private Integer administeredByNurseId;
    
    @Column(length = 50)
    private String administrationStatus; // Administered, Held, Refused, Not Given
    
    @Column(length = 500)
    private String notes;
    
    @Column(length = 500)
    private String sideEffects;
    
    @Column(nullable = false, columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime createdAt;
    
    @Column(columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime updatedAt;
}
