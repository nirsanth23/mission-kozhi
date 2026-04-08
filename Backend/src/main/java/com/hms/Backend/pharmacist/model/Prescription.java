package com.hms.Backend.pharmacist.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "doctor_prescriptions")
public class Prescription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String doctorCode;
    private String doctorName;
    private String patientCode;
    private String patientName;
    private String status;
    private String notes;
    private LocalDateTime sentToPharmacyAt;
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "prescription", fetch = FetchType.EAGER)
    // No CascadeType, no orphanRemoval — read only side
    private List<PrescriptionItem> items = new ArrayList<>();

    // getters and setters...
}