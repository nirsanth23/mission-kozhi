package com.hms.Backend.doctor.model;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "doctor_referrals")
@Getter
@Setter
public class DoctorReferral {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String patientCode;

    @Column(nullable = false, length = 180)
    private String patientName;

    @Column(nullable = false, length = 60)
    private String referredByDoctorCode;

    @Column(nullable = false, length = 180)
    private String referredByDoctorName;

    @Column(nullable = false, length = 60)
    private String referredToDoctorCode;

    @Column(nullable = false, length = 180)
    private String referredToDoctorName;

    @Column(name = "visit_id")
    private Long visitId;

    @Column(length = 2000)
    private String notes;

    @Column(nullable = false, length = 40)
    private String status;

    @Column(nullable = false)
    private Boolean seenByReceiver;

    @Column
    private LocalDateTime seenAt;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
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
