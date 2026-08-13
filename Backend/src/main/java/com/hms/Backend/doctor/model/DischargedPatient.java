package com.hms.Backend.doctor.model;

import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "discharged_patients")
@Getter
@Setter
public class DischargedPatient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", nullable = false)
    private String patientId;

    @Column(name = "patient_name", nullable = false)
    private String patientName;

    @Column(name = "ward")
    private String ward;

    @Column(name = "bed")
    private String bed;

    @Column(name = "diagnosis")
    private String diagnosis;

    @Column(name = "admission_date")
    private String admissionDate;

    @Column(name = "discharge_date")
    private String dischargeDate;

    @Column(name = "doctor_id")
    private String doctorId;

    @Column(name = "doctor_name")
    private String doctorName;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
