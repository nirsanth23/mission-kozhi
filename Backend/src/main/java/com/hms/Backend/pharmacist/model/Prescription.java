package com.hms.Backend.pharmacist.model;

import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "doctor_prescriptions")
@Getter
@Setter
public class Prescription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String doctorCode;
    private String doctorName;
    private String patientCode;
    private String patientName;
    private String status;
    private String priority;
    private String notes;
    @Column(name = "billed_amount", precision = 12, scale = 2)
    private BigDecimal billedAmount;
    private LocalDateTime sentToPharmacyAt;
    private LocalDateTime updatedAt;

    @Column(name = "visit_id")
    private Long visitId;

    @Column(name = "payment_method")
    private String paymentMethod;

    private Boolean deleted = false;

    @OneToMany(mappedBy = "prescription", fetch = FetchType.EAGER)
    // Leave write ownership with the doctor workflow to prevent pharmacy reads from mutating line items.
    private List<PrescriptionItem> items = new ArrayList<>();
































}