package com.hms.Backend.nurse.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Column;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalTime;

@Data
@Entity
@Table(name = "nurse_food_requests")
public class NurseFoodRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String scopeType; // WARD or ICU

    private Long wardOrUnitId;

    @Column(nullable = false)
    private String wardOrUnitName;

    @Column(nullable = false)
    private String requestedByNurseId;

    @Column(nullable = false)
    private String requestedByNurseName;

    @Column(nullable = false)
    private String requestedByRole; // WARD_INCHARGE_NURSE or ICU_INCHARGE_NURSE

    @Column(nullable = false)
    private String mealType; // BREAKFAST, LUNCH, DINNER, SNACK, OTHER

    private int patientCount;

    @Column(length = 500)
    private String specialInstructions;

    @Column(nullable = false)
    private LocalDate requestDate;

    @Column(nullable = false)
    private LocalTime requestTime;

    @Column(nullable = false)
    private String status; // PENDING, RECEIVED

    private LocalDate receivedDate;
    private LocalTime receivedTime;
    private String receivedByNurseId;
}
