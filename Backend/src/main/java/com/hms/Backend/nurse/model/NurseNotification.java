package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_notifications")
@Data
public class NurseNotification {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nurse_id")
    private String nurseId;

    private String type;

    @Column(length = 1000)
    private String detail;

    private String title;

    @Column(name = "unit_name")
    private String unitName;

    @Column(name = "week_start_date")
    private java.time.LocalDate weekStartDate;

    @Column(name = "schedule_hash")
    private String scheduleHash;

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
