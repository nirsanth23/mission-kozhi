package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "discharge_checklists")
@Data
public class DischargeChecklist {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", unique = true, nullable = false)
    private String patientId;

    @Column(name = "marked_for_discharge")
    private Boolean markedForDischarge = false;

    @Column(name = "marked_for_discharge_by")
    private String markedForDischargeBy;

    @Column(name = "marked_for_discharge_at")
    private LocalDateTime markedForDischargeAt;

    @Column(name = "pharmacy_clearance")
    private Boolean pharmacyClearance = false;

    @Column(name = "pharmacy_clearance_by")
    private String pharmacyClearanceBy;

    @Column(name = "pharmacy_clearance_at")
    private LocalDateTime pharmacyClearanceAt;

    @Column(name = "billing_clearance")
    private Boolean billingClearance = false;

    @Column(name = "billing_clearance_by")
    private String billingClearanceBy;

    @Column(name = "billing_clearance_at")
    private LocalDateTime billingClearanceAt;

    @Column(name = "physical_discharge")
    private Boolean physicalDischarge = false;

    @Column(name = "physical_discharge_by")
    private String physicalDischargeBy;

    @Column(name = "physical_discharge_at")
    private LocalDateTime physicalDischargeAt;

    @Column(name = "clinical_summary", length = 2000)
    private String clinicalSummary;

    @Column(name = "home_care_instructions", length = 2000)
    private String homeCareInstructions;

    @Column(name = "discharge_type")
    private String dischargeType;

    @Column(name = "discharge_date")
    private String dischargeDate;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
