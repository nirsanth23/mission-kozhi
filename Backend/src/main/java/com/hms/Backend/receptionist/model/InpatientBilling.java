package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;

@Entity
@Table(name = "receptionist_inpatient_billings")
@Getter
@Setter
public class InpatientBilling {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String invoiceId;

    private String patientId;
    private String patientName;
    private String doctorIncharge;
    private String admitDate;
    private String dischargeDate;

    private java.math.BigDecimal totalAmount = java.math.BigDecimal.ZERO;
    private String paymentMethod = "-";
    private String status = "Pending";
    private String insuranceClaimStatus;
    private java.math.BigDecimal insuranceApprovedAmount = java.math.BigDecimal.ZERO;
    private java.math.BigDecimal remainingBalance = java.math.BigDecimal.ZERO;

    @Column(columnDefinition = "TEXT")
    private String roomChargesJson;

    @Column(columnDefinition = "TEXT")
    private String nursingChargesJson;

    private String paidDate;

    @org.hibernate.annotations.CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private java.time.LocalDateTime createdAt;

    @org.hibernate.annotations.UpdateTimestamp
    @Column(name = "updated_at")
    private java.time.LocalDateTime updatedAt;

    public InpatientBilling() {}
}
