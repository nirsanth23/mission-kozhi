package com.hms.Backend.nurse.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_inpatient_visits")
@Getter
@Setter
public class NurseInpatientVisit {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String patientId;

    @Column(nullable = false)
    private String nurseId;

    private String patientName;
    private String nurseName;

    @Column(nullable = false)
    private LocalDateTime visitDateTime;

    @Column(nullable = false, length = 50)
    private String visitType = "Routine Round"; // Routine Round, Emergency, Post-Op Check, Medication

    @Column(length = 500)
    private String activities;

    @Column(length = 500)
    private String notes;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal fee = new BigDecimal("500.00"); // Base fee per visit

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (visitDateTime == null) visitDateTime = LocalDateTime.now();
    }

    // Getters and Setters





















}