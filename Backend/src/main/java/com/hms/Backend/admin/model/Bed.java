package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;

@Entity
@Table(name = "beds")
@Getter
@Setter
public class Bed {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "bed_number", nullable = false)
    private int bedNumber;

    @Column(name = "patient_name")
    private String patientName;

    @Column(name = "doctor_id", length = 80)
    private String doctorId;

    @Column(name = "doctor_name")
    private String doctorName;

    @Column(nullable = false)
    private String status = "Available";

    @Column(name = "ward_unit", nullable = false)
    private String wardUnit;

    @Column(name = "room_type")
    private String roomType = "General"; // General, Semi-Private, Private

    @Column(name = "room_category")
    private String roomCategory = "Inpatient"; // Inpatient, OPD, Dressing, Injection, Consultant

    // Constructors
    public Bed() {}

    public Bed(int bedNumber, String patientName, String status, String wardUnit) {
        this.bedNumber = bedNumber;
        this.patientName = patientName;
        this.status = status;
        this.wardUnit = wardUnit;
    }

    // Getters and Setters

















}
