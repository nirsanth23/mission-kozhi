package com.hms.Backend.doctor.model;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "patient_details")
@Getter
@Setter
public class DoctorPatient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String patientCode;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 30)
    private String nic;

    @Column(length = 30)
    private String mobileNumber;

    private LocalDate dateOfBirth;

    private LocalDate admittedOn;

    @Column(length = 500)
    private String allergies;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    public DoctorPatient() {
    }






















    @PrePersist
    @PreUpdate
    public void touchUpdatedAt() {
        this.updatedAt = LocalDateTime.now();
    }
}