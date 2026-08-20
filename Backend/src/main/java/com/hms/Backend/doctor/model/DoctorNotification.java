package com.hms.Backend.doctor.model;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "doctor_notifications")
@Getter
@Setter
public class DoctorNotification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "doctor_id")
    private String doctorId;

    @Column(name = "doctor_name")
    private String doctorName;

    @Column(name = "unit_name")
    private String unitName;

    @Column(name = "week_start_date")
    private java.time.LocalDate weekStartDate;

    @Column(name = "schedule_hash")
    private String scheduleHash;

    @Column(name = "title", nullable = false, length = 150)
    private String title;

    @Column(name = "message", nullable = false, length = 1000)
    private String message;

    @Column(name = "type", nullable = false, length = 30)
    private String type;

    @Column(name = "\"read\"")
    private Boolean read = false;

    @Column(name = "is_read")
    private Boolean isRead = false;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public DoctorNotification() {
    }

    public void setRead(Boolean read) {
        this.read = read;
        this.isRead = read;
    }

    @PrePersist
    public void initializeCreatedAt() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.read == null) {
            this.read = Boolean.FALSE;
        }
        if (this.isRead == null) {
            this.isRead = Boolean.FALSE;
        }
    }
}