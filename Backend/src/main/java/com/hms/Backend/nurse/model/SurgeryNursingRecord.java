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

    // Safety Check
    @Column(name = "safety_check_confirmed")
    private Boolean safetyCheckConfirmed = false;

    // Positioning
    @Column(name = "positioning")
    private String positioning;
    
    @Column(name = "skin_prep_completed")
    private Boolean skinPrepCompleted = false;

    // Initial Count
    @Column(name = "initial_instruments_status")
    private String initialInstrumentsStatus; // "Correct", "Discrepancy"

    @Column(name = "initial_sponges_status")
    private String initialSpongesStatus;

    @Column(name = "initial_needles_status")
    private String initialNeedlesStatus;

    // Final Count
    @Column(name = "final_instruments_status")
    private String finalInstrumentsStatus;

    @Column(name = "final_sponges_status")
    private String finalSpongesStatus;

    @Column(name = "final_needles_status")
    private String finalNeedlesStatus;

    @Column(name = "count_discrepancy_note", columnDefinition = "TEXT")
    private String countDiscrepancyNote;

    // Specimens
    @Column(name = "specimen_collected")
    private Boolean specimenCollected = false;

    @Column(name = "specimen_description")
    private String specimenDescription;

    @Column(name = "specimen_label_confirmed")
    private Boolean specimenLabelConfirmed = false;

    @Column(name = "specimen_collected_time")
    private LocalDateTime specimenCollectedTime;

    @Column(name = "specimen_destination")
    private String specimenDestination;

    @Column(name = "specimen_note", columnDefinition = "TEXT")
    private String specimenNote;

    // Equipment / Devices
    @Column(name = "equipment_device_name")
    private String equipmentDeviceName;

    @Column(name = "equipment_identifier")
    private String equipmentIdentifier;

    @Column(name = "equipment_note", columnDefinition = "TEXT")
    private String equipmentNote;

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
