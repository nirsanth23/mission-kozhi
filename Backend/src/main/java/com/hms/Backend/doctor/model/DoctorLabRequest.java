package com.hms.Backend.doctor.model;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "doctor_lab_requests")
public class DoctorLabRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String doctorCode;

    @Column(nullable = false, length = 180)
    private String doctorName;

    @Column(nullable = false, length = 60)
    private String patientCode;

    @Column(nullable = false, length = 180)
    private String patientName;

    @Column(nullable = false, length = 40)
    private String status;

    @Column(unique = true, length = 120)
    private String clientRequestId;

    @Column(length = 2000)
    private String notes;

    @Column(nullable = false)
    private LocalDateTime sentToLabAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "request", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DoctorLabRequestItem> items = new ArrayList<>();

    public DoctorLabRequest() {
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

    public List<DoctorLabRequestItem> getItems() {
        return items;
    }

    public void setItems(List<DoctorLabRequestItem> items) {
        this.items.clear();
        if (items != null) {
            for (DoctorLabRequestItem item : items) {
                addItem(item);
            }
        }
    }

    public void addItem(DoctorLabRequestItem item) {
        item.setRequest(this);
        this.items.add(item);
    }

    @PrePersist
    @PreUpdate
    public void touchUpdatedAt() {
        this.updatedAt = LocalDateTime.now();
        if (this.status == null || this.status.isBlank()) {
            this.status = "SENT_TO_LAB";
        }
        if (this.sentToLabAt == null) {
            this.sentToLabAt = LocalDateTime.now();
        }
    }
}
