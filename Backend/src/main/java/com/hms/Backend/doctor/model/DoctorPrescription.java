package com.hms.Backend.doctor.model;

import lombok.Getter;
import lombok.Setter;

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
@Getter
@Setter
public class DoctorPrescription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 60)
    private String doctorCode;

    @Column(length = 150)
    private String doctorName;

    @Column(name = "client_request_id", unique = true, length = 120)
    private String clientRequestId;

    @Column(length = 60)
    private String patientCode;

    @Column(nullable = false, length = 180)
    private String patientName;

    @Column(nullable = false, length = 40)
    private String status;

    @Column(length = 40)
    private String priority;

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
