package com.hms.Backend.receptionist.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "appointments")
@Data
public class PatientAppointment {

    @Id
    @Column(name = "appointment_id", length = 255)
    private String appointmentId;

    @Column(name = "appointment_date")
    private String appointmentDate;

    @Column(name = "appointment_time")
    private String appointmentTime;

    @Column(name = "checkin_time")
    private String checkinTime;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(length = 1000)
    private String notes;

    private String status;

    private String department;

    @Column(name = "doctor_name")
    private String doctorName;

    @Column(name = "consultation_type")
    private String consultationType;

    private String priority;

    @Column(name = "patient_id")
    private String patientId;

    @Column(name = "patient_name")
    private String patientName;

    @Column(name = "scheduled_at")
    private LocalDateTime scheduledAt;

    @Column(name = "queue_number")
    private Integer queueNumber;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        scheduledAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
