package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "admin_invoices")
@Data
public class AdminInvoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String invoiceNumber;

    @Column(nullable = false)
    private String patientName;

    @Column(nullable = false)
    private String patientId;

    // Billing Breakdown
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal subtotalAmount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal taxAmount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    private BigDecimal discountPercentage = BigDecimal.ZERO;
    private BigDecimal discountFixed = BigDecimal.ZERO;
    private BigDecimal discountAmount = BigDecimal.ZERO; // calculated
    private String promotionalOffer;
    
    private BigDecimal waiverAmount = BigDecimal.ZERO;
    private String waiverReason;

    // Insurance
    private String insuranceProvider;
    private String policyNumber;
    
    // Eligible, Not Eligible, Needs Review
    private String insuranceEligibleStatus;
    private BigDecimal insuranceCoveragePercentage = BigDecimal.ZERO;
    
    private BigDecimal insuranceCoveredAmount = BigDecimal.ZERO;
    private BigDecimal patientPayableAmount = BigDecimal.ZERO;
    
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal netAmount = BigDecimal.ZERO;

    // Payments Tracking
    @Column(precision = 12, scale = 2)
    private BigDecimal amountPaid = BigDecimal.ZERO;
    
    @Column(precision = 12, scale = 2)
    private BigDecimal amountRefunded = BigDecimal.ZERO;
    
    @Column(precision = 12, scale = 2)
    private BigDecimal balanceDue = BigDecimal.ZERO;

    // Draft, Pending, Locked, Partially Paid, Paid, Overdue, Cancelled, Refunded
    @Column(nullable = false)
    private String status;

    private LocalDateTime dueDate;
    
    // Audit times
    private LocalDateTime lockedAt;
    private LocalDateTime paidAt;
    private LocalDateTime cancelledAt;

    @OneToMany(mappedBy = "invoice", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AdminInvoiceItem> items = new ArrayList<>();

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}
