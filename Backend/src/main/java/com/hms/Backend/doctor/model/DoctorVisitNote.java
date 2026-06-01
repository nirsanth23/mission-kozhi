package com.hms.Backend.doctor.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "doctor_visit_notes")
@Getter
@Setter
public class DoctorVisitNote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "visit_id", nullable = false)
    private Long visitId;

    @Column(nullable = false, length = 60)
    private String patientCode;

    @Column(nullable = false, length = 60)
    private String doctorCode;

    @Column(name = "note_text", nullable = false, length = 4000)
    private String noteText;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

















    @PrePersist
    public void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
