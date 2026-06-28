package com.hms.Backend.admin.model;

import com.hms.Backend.admin.enums.ClaimStatus;
import com.hms.Backend.admin.enums.EligibilityStatus;
import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "admin_insurance_claims")
@Data
public class AdminInsuranceClaim {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String claimNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invoice_id")
    private AdminInvoice invoice;

    @Column(nullable = false)
    private String patientName;

    @Column(nullable = false)
    private String patientId;

    @Column(nullable = false)
    private String providerName;

    @Column(nullable = false)
    private String policyNumber;
    
    private String coverageDetails;
    private LocalDate policyValidFrom;
    private LocalDate policyValidTo;
    
    @Column(precision = 12, scale = 2)
    private BigDecimal coverageLimit;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal claimedAmount = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal approvedAmount = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal rejectedAmount = BigDecimal.ZERO;
    
    @Column(precision = 12, scale = 2)
    private BigDecimal patientPayableAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ClaimStatus status;

    @Enumerated(EnumType.STRING)
    private EligibilityStatus eligibilityStatus;

    private String rejectionReason;
    
    @Column(columnDefinition = "TEXT")
    private String reviewNotes;
    
    private String reviewedBy;

    // Audit times
    private LocalDateTime submittedAt;
    private LocalDateTime reviewedAt;
    private LocalDateTime approvedAt;
    private LocalDateTime rejectedAt;
    private LocalDateTime settledAt;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}
