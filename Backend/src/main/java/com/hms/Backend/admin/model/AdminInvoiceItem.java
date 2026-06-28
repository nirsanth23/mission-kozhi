package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "admin_invoice_items")
@Data
public class AdminInvoiceItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invoice_id", nullable = false)
    private AdminInvoice invoice;

    @Column(nullable = false)
    private String itemName;

    // Consultation, Lab, Pharmacy, Ward, Other
    private String serviceType;

    private String description;

    @Column(nullable = false)
    private Integer quantity = 1;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalPrice = BigDecimal.ZERO;

    private String serviceReferenceId; // Useful for preventing duplicate charges

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
