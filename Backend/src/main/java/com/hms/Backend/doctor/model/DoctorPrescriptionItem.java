package com.hms.Backend.doctor.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "doctor_prescription_items")
@Getter
@Setter
public class DoctorPrescriptionItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "prescription_id", nullable = false)
    private DoctorPrescription prescription;

    @Column(nullable = false, length = 40)
    private String medicineCode;

    @Column(nullable = false, length = 180)
    private String medicineName;

    @Column(nullable = false, length = 80)
    private String quantity;

    @Column(nullable = false, length = 40)
    private String mealTime;

    @Column(nullable = false, length = 20)
    private String morningDose;

    @Column(nullable = false, length = 20)
    private String afternoonDose;

    @Column(nullable = false, length = 20)
    private String nightDose;

    @Column(nullable = true, length = 80)
    private String duration;

    @Column(name = "special_instructions", nullable = true, length = 1000)
    private String specialInstructions;

    public DoctorPrescriptionItem() {
    }
}
