package com.hms.Backend.doctor.model;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "doctor_referrals", indexes = {
    @Index(name = "idx_doctor_referrals_to_doctor", columnList = "referred_to_doctor_code, created_at DESC"),
    @Index(name = "idx_doctor_referrals_from_doctor", columnList = "referred_by_doctor_code, created_at DESC"),
    @Index(name = "idx_doctor_referrals_visit", columnList = "visit_id")
})
@Getter
@Setter
public class DoctorReferral {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_code", nullable = false, length = 60)
    private String patientCode;

    @Column(name = "patient_name", nullable = false, length = 180)
    private String patientName;

    @Column(name = "referred_by_doctor_code", nullable = false, length = 60)
    private String referredByDoctorCode;

    @Column(name = "referred_by_doctor_name", nullable = false, length = 180)
    private String referredByDoctorName;

    @Column(name = "referred_to_doctor_code", nullable = false, length = 60)
    private String referredToDoctorCode;

    @Column(name = "referred_to_doctor_name", nullable = false, length = 180)
    private String referredToDoctorName;

    @Column(name = "visit_id")
    private Long visitId;

    @Column(name = "notes", length = 2000)
    private String notes;

    @Column(name = "status", nullable = false, length = 40)
    private String status;

    @Column(name = "seen_by_receiver", nullable = false)
    private Boolean seenByReceiver;

    @Column(name = "seen_at")
    private LocalDateTime seenAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
        if (status == null || status.isBlank()) {
            status = "PENDING";
        }
        if (seenByReceiver == null) {
            seenByReceiver = Boolean.FALSE;
        }
    }

    @PreUpdate
    public void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
