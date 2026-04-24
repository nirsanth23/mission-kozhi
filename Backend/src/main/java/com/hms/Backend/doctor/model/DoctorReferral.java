package com.hms.Backend.doctor.model;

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

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getPatientCode() {
        return patientCode;
    }

    public void setPatientCode(String patientCode) {
        this.patientCode = patientCode;
    }

    public String getPatientName() {
        return patientName;
    }

    public void setPatientName(String patientName) {
        this.patientName = patientName;
    }

    public String getReferredByDoctorCode() {
        return referredByDoctorCode;
    }

    public void setReferredByDoctorCode(String referredByDoctorCode) {
        this.referredByDoctorCode = referredByDoctorCode;
    }

    public String getReferredByDoctorName() {
        return referredByDoctorName;
    }

    public void setReferredByDoctorName(String referredByDoctorName) {
        this.referredByDoctorName = referredByDoctorName;
    }

    public String getReferredToDoctorCode() {
        return referredToDoctorCode;
    }

    public void setReferredToDoctorCode(String referredToDoctorCode) {
        this.referredToDoctorCode = referredToDoctorCode;
    }

    public String getReferredToDoctorName() {
        return referredToDoctorName;
    }

    public void setReferredToDoctorName(String referredToDoctorName) {
        this.referredToDoctorName = referredToDoctorName;
    }

    public Long getVisitId() {
        return visitId;
    }

    public void setVisitId(Long visitId) {
        this.visitId = visitId;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Boolean getSeenByReceiver() {
        return seenByReceiver;
    }

    public void setSeenByReceiver(Boolean seenByReceiver) {
        this.seenByReceiver = seenByReceiver;
    }

    public LocalDateTime getSeenAt() {
        return seenAt;
    }

    public void setSeenAt(LocalDateTime seenAt) {
        this.seenAt = seenAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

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
