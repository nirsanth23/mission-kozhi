package com.hms.Backend.doctor.dto;

import java.time.LocalDateTime;

public class DoctorReferralDto {

    private Long id;
    private String patientCode;
    private String patientName;
    private String referredByDoctorCode;
    private String referredByDoctorName;
    private String referredToDoctorCode;
    private String referredToDoctorName;
    private Long visitId;
    private String notes;
    private String status;
    private Boolean seenByReceiver;
    private LocalDateTime seenAt;
    private LocalDateTime createdAt;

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
}
