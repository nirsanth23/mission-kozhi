package com.hms.Backend.doctor.dto;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

@JsonPropertyOrder({"id", "doctorCode", "doctorName", "patientCode", "patientName", "status", "sentToPharmacyAt", "updatedAt", "clientRequestId", "notes", "items"})
public class DoctorPrescriptionDto {

    private Long id;
    private String doctorCode;
    private String doctorName;
    private String patientCode;
    private String patientName;
    private String status;
    private LocalDateTime sentToPharmacyAt;
    private LocalDateTime updatedAt;
    private String clientRequestId;
    private String notes;
    private Long visitId;
    private List<DoctorPrescriptionItemDto> items = new ArrayList<>();

    public DoctorPrescriptionDto() {
    }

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

    public String getClientRequestId() {
        return clientRequestId;
    }

    public void setClientRequestId(String clientRequestId) {
        this.clientRequestId = clientRequestId;
    }

    public Long getVisitId() {
        return visitId;
    }

    public void setVisitId(Long visitId) {
        this.visitId = visitId;
    }

    public List<DoctorPrescriptionItemDto> getItems() {
        return items;
    }

    public void setItems(List<DoctorPrescriptionItemDto> items) {
        this.items = items;
    }
}
