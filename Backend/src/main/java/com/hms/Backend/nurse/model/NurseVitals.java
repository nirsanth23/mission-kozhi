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
    
    @Column(name = "nurse_id")
    private String nurseId;

    @Column(length = 50)
    private String status;
    @Column(name = "heart_rate", length = 20)
    private String heartRate;
    @Column(name = "blood_pressure", length = 20)
    private String bloodPressure;
    @Column(length = 20)
    private String spo2;
    @Column(length = 20)
    private String temperature;
    @Column(length = 20)
    private String height;
    @Column(length = 20)
    private String weight;
    @Column(length = 50)
    private String glucose;
    @Column(length = 50)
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
