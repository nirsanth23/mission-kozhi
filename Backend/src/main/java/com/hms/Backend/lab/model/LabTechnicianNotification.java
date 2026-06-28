package com.hms.Backend.lab.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "lab_technician_notifications")
@Data
public class LabTechnicianNotification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "lab_tech_id", nullable = false)
    private String labTechId;

    @Column(name = "unit_name", nullable = false)
    private String unitName;

    @Column(name = "week_start_date", nullable = false)
    private LocalDate weekStartDate;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 2000)
    private String message;

    @Column(name = "schedule_hash", length = 2000)
    private String scheduleHash;

    private String type;

    @Column(name = "is_critical")
    private Boolean isCritical = false;

    @Column(name = "is_read")
    private Boolean isRead = false;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
