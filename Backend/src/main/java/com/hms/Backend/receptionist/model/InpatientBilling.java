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
    private String admitDate;
    private String dischargeDate;

    private java.math.BigDecimal totalAmount = java.math.BigDecimal.ZERO;
    private String paymentMethod = "-";
    private String status = "Pending";

    private java.math.BigDecimal insuranceApprovedAmount = java.math.BigDecimal.ZERO;
    private java.math.BigDecimal remainingBalance = java.math.BigDecimal.ZERO;

    @Column(columnDefinition = "TEXT")
    private String roomChargesJson;

    @Column(columnDefinition = "TEXT")
    private String doctorChargesJson;

    @Column(columnDefinition = "TEXT")
    private String nursingChargesJson;

    public InpatientBilling() {}
}
