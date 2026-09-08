package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "receptionist_insurance_claims")
@Getter
@Setter
public class InsuranceClaim {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String claimId;

    private String invoiceId;
    private String patientId;
    private String patientName;
    private String insuranceCompany;
    private String policyNumber;

    private BigDecimal totalBill = BigDecimal.ZERO;
    private String claimStatus = "Pending"; // Pending, Approved, Partially Approved, Rejected
    private BigDecimal approvedAmount = BigDecimal.ZERO;
    private BigDecimal remainingBalance = BigDecimal.ZERO;

    private String claimDate;
    private String createdAt;

    public InsuranceClaim() {}
}
