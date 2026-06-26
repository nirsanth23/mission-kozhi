package com.hms.Backend.doctor.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "therapy_plan")
@Getter
@Setter
public class TherapyPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_code", nullable = false, length = 50)
    private String patientCode;

    @Column(name = "patient_name", nullable = false, length = 150)
    private String patientName;

    @Column(name = "doctor_code", nullable = false, length = 50)
    private String doctorCode;

    @Column(name = "diagnosis", nullable = false, length = 2000)
    private String diagnosis;

    @Column(name = "therapy_type", nullable = false, length = 100)
    private String therapyType;

    @Column(name = "frequency", nullable = false)
    private Integer frequency;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(name = "goals", length = 2000)
    private String goals;

    @Column(name = "status", nullable = false, length = 50)
    private String status;

    @Column(name = "last_session", length = 100)
    private String lastSession;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (status == null) {
            status = "Active";
        }
        if (lastSession == null) {
            lastSession = "No sessions logged yet";
        }
    }
}
