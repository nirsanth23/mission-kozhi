package com.hms.Backend.doctor.model;

import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "inpatient_history")
@Getter
@Setter
public class InpatientHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", nullable = false)
    private String patientId;

    @Column(name = "patient_name")
    private String patientName;

    @Column(name = "action_type", nullable = false)
    private String actionType; // ADMITTED, MOVED, DISCHARGED

    @Column(name = "description", nullable = false, columnDefinition = "TEXT")
    private String description;

    @CreationTimestamp
    @Column(name = "action_date", updatable = false)
    private LocalDateTime actionDate;

    @Column(name = "visit_id")
    private Long visitId;

    @Column(name = "previous_ward")
    private String previousWard;

    @Column(name = "previous_bed")
    private String previousBed;

    @Column(name = "admit_doctor_id")
    private String admitDoctorId;

    @Column(name = "admit_doctor_name")
    private String admitDoctorName;

    @Column(name = "discharge_doctor_id")
    private String dischargeDoctorId;

    @Column(name = "discharge_doctor_name")
    private String dischargeDoctorName;
}
