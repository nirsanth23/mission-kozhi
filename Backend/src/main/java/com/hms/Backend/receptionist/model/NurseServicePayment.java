package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "receptionist_nurse_service_payments")
@Getter
@Setter
public class NurseServicePayment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "invoice_id", nullable = false, unique = true)
    private String invoiceId;

    @Column(name = "patient_name", nullable = false)
    private String patientName;

    @Column(name = "patient_code")
    private String patientCode;
    
    @Column(name = "nurse_name", nullable = false)
    private String nurseName;
    
    @Column(name = "service_type", nullable = false, length = 1000)
    private String serviceType;

    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.EAGER, orphanRemoval = true)
    @JoinColumn(name = "payment_id")
    private List<NurseServicePaymentItem> items = new ArrayList<>();

    @Column(nullable = false)
    private LocalDate date;

    @Column(nullable = false)
    private Double amount;

    @Column(nullable = false)
    private String method = "-";

    @Column(nullable = false)
    private String status = "Pending";

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public NurseServicePayment() {}
}
