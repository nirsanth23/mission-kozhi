package com.hms.Backend.doctor.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "patients_visits", indexes = {
    @Index(name = "idx_patient_visit", columnList = "patient_code, visit_date")
})
@Data
@NoArgsConstructor
public class PatientVisit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "visit_id")
    private Long visitId;

    @Column(name = "patient_code", nullable = false, length = 60)
    private String patientCode;

    @Column(name = "doctor_code", nullable = false, length = 60)
    private String doctorCode;

    @Column(name = "visit_date", nullable = false)
    private LocalDateTime visitDate;

    @Column(name = "visit_type", nullable = false, length = 60)
    private String visitType;

    @Column(name = "status", nullable = false, length = 40)
    private String status;

    @Column(name = "notes", length = 2000)
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        if (visitDate == null) {
            visitDate = LocalDateTime.now();
        }
        if (status == null) {
            status = "pending";
        }
    }

    public PatientVisit(String patientCode, String doctorCode, String visitType, String notes) {
        this.patientCode = patientCode;
        this.doctorCode = doctorCode;
        this.visitType = visitType;
        this.notes = notes;
        this.status = "completed";
        this.visitDate = LocalDateTime.now();
    }
}
