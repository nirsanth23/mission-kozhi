package com.hms.Backend.doctor.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "inpatients")
@Getter
@Setter
public class DoctorInpatient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", nullable = false)
    private String patientId;

    @Column(name = "patient_name", nullable = false)
    private String patientName;

    @Column(name = "ward", nullable = false)
    private String ward;

    @Column(name = "bed", nullable = true)
    private String bed;

    @Column(name = "diagnosis", nullable = false)
    private String diagnosis;

    @Column(name = "admission_date", nullable = false)
    private String admissionDate;

    @Column(name = "doctor_id", nullable = false)
    private String doctorId;

    @Column(name = "doctor_name", nullable = false)
    private String doctorName;

    @Column(name = "status", nullable = false)
    private String status = "In Ward";

    @Column(name = "visit_id")
    private Long visitId;
}
