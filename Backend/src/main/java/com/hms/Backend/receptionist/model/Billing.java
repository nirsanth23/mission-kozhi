package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "receptionist_billings")
@Getter
@Setter
public class Billing {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_name", nullable = false)
    private String patientName;

    @Column(name = "patient_ref", nullable = false)
    private String patientRef;

    @Column(name = "transaction_id", nullable = false, unique = true)
    private String transactionId;

    @Column(nullable = false)
    private String method;

    @Column(nullable = false)
    private String status; // Completed, Pending, Declined

    @Column(nullable = false)
    private Double amount;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Billing() {}

    public Billing(String patientName, String patientRef, String transactionId, String method, String status, Double amount) {
        this.patientName = patientName;
        this.patientRef = patientRef;
        this.transactionId = transactionId;
        this.method = method;
        this.status = status;
        this.amount = amount;
    }
}
