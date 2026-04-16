package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_vitals")
@Data
public class NurseVitals {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id")
    private String patientId;

    private String status;
    @Column(name = "heart_rate")
    private String heartRate;
    @Column(name = "blood_pressure")
    private String bloodPressure;
    private String spo2;

    private String temperature;
    private String glucose;
    private String cholesterol;
    
    @Column(length = 2000)
    private String notes;
    
    @Column(name = "attachment_url")
    private String attachmentUrl;

    @Column(name = "recorded_at", updatable = false)
    private LocalDateTime recordedAt;

    @PrePersist
    protected void onCreate() {
        recordedAt = LocalDateTime.now();
    }
}
