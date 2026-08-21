package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "surgery_nursing_records")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SurgeryNursingRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "surgery_id", nullable = false, unique = true)
    private Long surgeryId;

    // Preparation & Safety
    @Column(name = "safety_check_confirmed")
    private Boolean safetyCheckConfirmed = false;

    @Column(name = "positioning")
    private String positioning;
    
    @Column(name = "skin_prep_completed")
    private Boolean skinPrepCompleted = false;

    // Simple Verification Flags
    @Column(name = "surgical_counts_verified")
    private Boolean surgicalCountsVerified = false;

    @Column(name = "specimen_collected")
    private Boolean specimenCollected = false;

    @Column(name = "equipment_verified")
    private Boolean equipmentVerified = false;

    // Final Sign-Out
    @Column(name = "sign_out_completed")
    private Boolean signOutCompleted = false;

    @Column(name = "sign_out_time")
    private LocalDateTime signOutTime;

    // Audit Info
    @Column(name = "updated_by", length = 80)
    private String updatedBy; // Nurse ID

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
