package com.hms.Backend.doctor.dto;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

@JsonPropertyOrder({"id", "doctorCode", "doctorName", "patientCode", "patientName", "status", "sentToLabAt", "updatedAt", "clientRequestId", "notes", "items"})
public class DoctorLabRequestDto {

    private Long id;
    private String doctorCode;
    private String doctorName;
    private String patientCode;
    private String patientName;
    private String status;
    private LocalDateTime sentToLabAt;
    private LocalDateTime updatedAt;
    private String clientRequestId;
    private String notes;
    private List<DoctorLabRequestItemDto> items = new ArrayList<>();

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

    public LocalDateTime getSentToLabAt() {
        return sentToLabAt;
    }

    public void setSentToLabAt(LocalDateTime sentToLabAt) {
        this.sentToLabAt = sentToLabAt;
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

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public List<DoctorLabRequestItemDto> getItems() {
        return items;
    }

    public void setItems(List<DoctorLabRequestItemDto> items) {
        this.items = items;
    }
}
