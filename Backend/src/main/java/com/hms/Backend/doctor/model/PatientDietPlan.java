package com.hms.Backend.doctor.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

@Data
@Entity
@Table(name = "patient_diet_plans")
public class PatientDietPlan {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String patientId;
    private String patientName;
    private String dietType;
    private String duration;
    private String effectiveDate;
    private String instructions;
    private String allergies;
    private String doctorId;
    private String doctorName;
    private String status = "Active";
}
