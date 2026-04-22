package com.hms.Backend.pharmacist.dto;

import java.time.LocalDateTime;
import java.math.BigDecimal;
import java.util.List;

public class PrescriptionDto {
    private Long id;
    private String doctorCode;
    private String doctorName;
    private String patientCode;
    private String patientName;
    private String status;
    private String notes;
    private BigDecimal billedAmount;
    private LocalDateTime sentToPharmacyAt;
    private LocalDateTime updatedAt;
    private List<PrescriptionItemDto> items;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getDoctorCode() {
        return doctorCode;
    }

    public void setDoctorCode(String doctorCode) {
        this.doctorCode = doctorCode;
    }

    public String getDoctorName() {
        return doctorName;
    }

    public void setDoctorName(String doctorName) {
        this.doctorName = doctorName;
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public BigDecimal getBilledAmount() {
        return billedAmount;
    }

    public void setBilledAmount(BigDecimal billedAmount) {
        this.billedAmount = billedAmount;
    }

    public LocalDateTime getSentToPharmacyAt() {
        return sentToPharmacyAt;
    }

    public void setSentToPharmacyAt(LocalDateTime sentToPharmacyAt) {
        this.sentToPharmacyAt = sentToPharmacyAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public List<PrescriptionItemDto> getItems() {
        return items;
    }

    public void setItems(List<PrescriptionItemDto> items) {
        this.items = items;
    }
}