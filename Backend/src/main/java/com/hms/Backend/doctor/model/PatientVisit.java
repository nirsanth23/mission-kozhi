package com.hms.Backend.doctor.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "patients_visits")
@Data
@NoArgsConstructor
public class PatientVisit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "visit_id")
    private Long visitId;

    @Column(nullable = false, length = 60)
    private String patientCode;

    @Column(nullable = false, length = 60)
    private String doctorCode;

    @Column(name = "visit_date", nullable = false)
    private LocalDateTime visitDate;

    @Column(nullable = false, length = 60)
    private String visitType;

    @Column(nullable = false, length = 40)
    private String status;

    @Column(length = 2000)
    private String notes;

    @Column(nullable = false, updatable = false)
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
