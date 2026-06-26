package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "receptionist_billing_summary")
@Getter
@Setter
public class Billing {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "total_collected", nullable = false)
    private Double totalCollected;

    @Column(name = "pending_invoice_amount", nullable = false)
    private Double pendingInvoiceAmount;

    @Column(name = "insurance_approval", nullable = false)
    private Double insuranceApproval;

    @Column(name = "todays_transactions", nullable = false)
    private Integer todaysTransactions;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Billing() {}

    public Billing(Double totalCollected, Double pendingInvoiceAmount, Double insuranceApproval, Integer todaysTransactions) {
        this.totalCollected = totalCollected;
        this.pendingInvoiceAmount = pendingInvoiceAmount;
        this.insuranceApproval = insuranceApproval;
        this.todaysTransactions = todaysTransactions;
    }
}
