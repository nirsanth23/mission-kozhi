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
@Table(name = "doctor_prescriptions")
public class DoctorPrescription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 60)
    private String doctorCode;

    @Column(length = 150)
    private String doctorName;

    @Column(unique = true, length = 120)
    private String clientRequestId;

    @Column(length = 60)
    private String patientCode;

    @Column(nullable = false, length = 180)
    private String patientName;

    @Column(nullable = false, length = 40)
    private String status;

    @Column(length = 2000)
    private String notes;

    @Column(nullable = false)
    private LocalDateTime sentToPharmacyAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "visit_id")
    private Long visitId;

    @OneToMany(mappedBy = "prescription", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DoctorPrescriptionItem> items = new ArrayList<>();

    public DoctorPrescription() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getClientRequestId() {
        return clientRequestId;
    }

    public void setClientRequestId(String clientRequestId) {
        this.clientRequestId = clientRequestId;
    }

    public String getDoctorCode() {
        return doctorCode;
    }

    public void setDoctorCode(String doctorCode) {
        this.doctorCode = doctorCode;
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

    public String getDoctorName() {
        return doctorName;
    }

    public void setDoctorName(String doctorName) {
        this.doctorName = doctorName;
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

    public Long getVisitId() {
        return visitId;
    }

    public void setVisitId(Long visitId) {
        this.visitId = visitId;
    }

    public List<DoctorPrescriptionItem> getItems() {
        return items;
    }

    public void setItems(List<DoctorPrescriptionItem> items) {
        this.items.clear();
        if (items != null) {
            for (DoctorPrescriptionItem item : items) {
                addItem(item);
            }
        }
    }

    public void addItem(DoctorPrescriptionItem item) {
        item.setPrescription(this);
        this.items.add(item);
    }

    @PrePersist
    @PreUpdate
    public void touchUpdatedAt() {
        this.updatedAt = LocalDateTime.now();
        if (this.status == null || this.status.isBlank()) {
            this.status = "SENT_TO_PHARMACY";
        }
        if (this.sentToPharmacyAt == null) {
            this.sentToPharmacyAt = LocalDateTime.now();
        }
    }
}
