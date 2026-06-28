package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "admin_transactions")
@Data
public class AdminTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String transactionId;

    @Column(unique = true)
    private String receiptNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invoice_id", nullable = false)
    private AdminInvoice invoice;

    private String paymentName; // Optional, e.g., name of payer
    private String serviceDescription;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount = BigDecimal.ZERO;

    // Insurance, Direct Transfer, Cash, Card
    @Column(nullable = false)
    private String method;

    // PAYMENT, REFUND
    @Column(nullable = false)
    private String type;

    private String refundReason;

    // Completed, Failed, Pending, Cancelled
    @Column(nullable = false)
    private String status;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime transactionDate;
}
