package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_daily_notes")
@Data
public class NurseDailyNote {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id")
    private String patientId;

    @Column(name = "ward_bed")
    private String wardBed;

    @Column(name = "nurse_id")
    private String nurseId;

    @Column(name = "nurse_name")
    private String nurseName;

    private String shift;

    @Column(name = "note_category")
    private String category;

    @Column(name = "priority")
    private String priority;

    @Column(name = "note_content", columnDefinition = "TEXT")
    private String noteContent;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
