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

    @Column(name = "patient_name", length = 100)
    private String patientName;

    @Column(name = "doctor_id", length = 80)
    private String doctorId;

    @Column(name = "doctor_name", length = 100)
    private String doctorName;

    @Column(nullable = false, length = 50)
    private String status = "Available";

    @Column(name = "ward_unit", nullable = false, length = 100)
    private String wardUnit;

    @Column(name = "room_type", length = 50)
    private String roomType = "General"; // General, Semi-Private, Private

    @Column(name = "room_category", length = 50)
    private String roomCategory = "Inpatient"; // Inpatient, OPD, Dressing, Injection, Consultant

    @Column(name = "ward_id")
    private Long wardId;

    @Column(name = "patient_id", length = 80)
    private String patientId;

    @Column(name = "department_id")
    private Long departmentId;

    @Transient
    private String floor;

    @Column(name = "department", length = 150)
    private String department;

    @Column(name = "department_category", length = 150)
    private String departmentCategory;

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

