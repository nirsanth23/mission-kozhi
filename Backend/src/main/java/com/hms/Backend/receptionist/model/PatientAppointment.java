package com.hms.Backend.receptionist.model;

import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.receptionist.model.PatientRegistration;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "appointments")
@Data
public class PatientAppointment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "appointment_no")
    private Integer appointmentNo;

    @Column(name = "appointment_date")
    private String appointmentDate;

    @Column(name = "appointment_time")
    private String appointmentTime;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "patient_nic", referencedColumnName = "nic")
    private PatientRegistration patient;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "doctor_id", referencedColumnName = "id")
    private Doctor doctor;

    @Column(name = "booking_type")
    private String bookingType;

    private Boolean arrived;

    @Column(length = 1000)
    private String notes;

    @Column(length = 2000)
    private String diagnosis;

    private String status;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
