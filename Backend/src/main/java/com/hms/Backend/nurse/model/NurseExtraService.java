package com.hms.Backend.nurse.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_extra_services")
@Getter
@Setter
public class NurseExtraService {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String patientId;

    @Column(nullable = false)
    private String patientType = "INPATIENT"; // INPATIENT or OUTPATIENT

    @Column(nullable = false)
    private String nurseId;

    private String patientName;
    private String nurseName;

    @Column(nullable = false)
    private String serviceType; // Injection, Dressing, IV Cannulation, etc.

    @Column(length = 500)
    private String details;

    @Column(name = "dressing_request_id")
    private Long dressingRequestId;

    @Column(nullable = false)
    private Integer quantity = 1;

    @Column(precision = 12, scale = 2)
    private BigDecimal unitPrice = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal totalPrice = BigDecimal.ZERO;

    @Column(nullable = false, length = 20)
    private String status = "Completed";

    @Column(nullable = false)
    private LocalDateTime serviceDate;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private String paidDate; // YYYY-MM-DD — set when status changes to Paid

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (serviceDate == null) serviceDate = LocalDateTime.now();
        totalPrice = unitPrice.multiply(BigDecimal.valueOf(quantity));
    }

    // Getters and Setters





























}