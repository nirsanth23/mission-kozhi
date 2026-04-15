package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_transfers")
@Data
public class NurseTransfer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id")
    private String patientId;

    @Column(name = "patient_name")
    private String patientName;

    @Column(name = "from_ward")
    private String fromWard;

    @Column(name = "from_bed")
    private String fromBed;

    @Column(name = "to_ward")
    private String toWard;

    @Column(name = "to_bed")
    private String toBed;

    @Column(length = 1000)
    private String reason;

    @Column(name = "doctor_approved")
    private Boolean doctorApproved = false;

    @Column(name = "transferred_by")
    private String transferredBy;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
