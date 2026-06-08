package com.hms.Backend.receptionist.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "doctor_availability")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DoctorAvailability {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "doctor_id", nullable = false)
    private String doctorId; // e.g., HMS-DOC-001

    @Column(name = "availability_date", nullable = false)
    private LocalDate availabilityDate;

    @Column(name = "status", nullable = false)
    private String status = "Available"; // "Available", "Fully Booked", "On Leave", "Unavailable"

    @Column(name = "room_number")
    private String roomNumber;

    @Column(name = "available_slots")
    private Integer availableSlots = 0;

    @Column(name = "unavailable_slots")
    private Integer unavailableSlots = 0;

    @Column(name = "next_available_time")
    private String nextAvailableTime;

    @Column(name = "next_available_date")
    private String nextAvailableDate;

    @Column(name = "todays_appointments")
    private Integer todaysAppointments = 0;

    @Column(name = "notes", length = 1000)
    private String notes;

    @Column(name = "created_at")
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
