package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "doctor_consultation_fee")
@Getter
@Setter
public class DoctorConsultationFee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String doctorId;
    private String doctorName;
    private String specialization;

    private BigDecimal consultationFee = new BigDecimal("1500.00");
    private BigDecimal followupFee = new BigDecimal("1600.00");
    private BigDecimal emergencyFee = new BigDecimal("5000.00");

    private LocalDateTime updatedAt = LocalDateTime.now();

    public DoctorConsultationFee() {}

    @PrePersist
    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
