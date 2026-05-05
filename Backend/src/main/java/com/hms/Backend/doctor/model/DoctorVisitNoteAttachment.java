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
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "doctor_visit_note_attachments")
@Getter
@Setter
public class DoctorVisitNoteAttachment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "note_id", nullable = false)
    private DoctorVisitNote note;

    @Column(nullable = false, length = 255)
    private String fileName;

    @Column(length = 120)
    private String fileType;

    @Column(nullable = false, length = 1000000)
    private String fileDataUrl;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

















    @PrePersist
    public void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
