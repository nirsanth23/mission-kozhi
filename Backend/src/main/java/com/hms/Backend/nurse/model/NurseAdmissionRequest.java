package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_admission_requests")
@Data
public class NurseAdmissionRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id")
    private String patientId;

    @Column(name = "patient_name")
    private String patientName;

    private String gender;
    private String dob;

    @Column(name = "admitting_doctor")
    private String admittingDoctor;

    @Column(name = "admission_reason", length = 2000)
    private String admissionReason;

    private String ward;
    private String bed;

    @Column(name = "admission_notes", length = 2000)
    private String admissionNotes;

    @Column(name = "requested_by")
    private String requestedBy;

    // Status: PENDING, APPROVED, REJECTED
    private String status = "PENDING";
    
    @Column(name = "emergency_case")
    private boolean emergencyCase = false;

    @Column(name = "reviewed_by")
    private String reviewedBy;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
