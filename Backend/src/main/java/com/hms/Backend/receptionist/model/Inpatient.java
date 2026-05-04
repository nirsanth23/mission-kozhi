package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "receptionist_inpatient_admission")
@Getter
@Setter
public class Inpatient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String patientId;
    private String patientName;
    private String diagnosis;
    private String ward;
    private String room;
    private String doctorName;
    private String admissionDate;
    private String dischargeDate;
    
    private BigDecimal totalAmount = BigDecimal.ZERO;
    private String paymentStatus = "Pending";
    private String status = "ADMITTED"; // ADMITTED or DISCHARGED

    @CreationTimestamp
    private LocalDateTime createdAt;
    
    @UpdateTimestamp
    private LocalDateTime updatedAt;

    public Inpatient() {}




























}
