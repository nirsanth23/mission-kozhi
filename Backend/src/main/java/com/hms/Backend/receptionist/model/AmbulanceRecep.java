package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "ambulance_recep")
@Getter
@Setter
@NoArgsConstructor
public class AmbulanceRecep {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_id", unique = true, nullable = false)
    private String bookingId;

    @Column(name = "patient_name", nullable = false)
    private String patientName;

    @Column(name = "patient_id")
    private String patientId;

    @Column(name = "emergency_level")
    private String emergencyLevel; 

    @Column(name = "ambulance_type")
    private String ambulanceType; 

    @Column(name = "driver_id")
    private Long driverId;

    @Column(name = "driver_name")
    private String driverName;

    @Column(name = "pickup_location", nullable = false)
    private String pickupLocation;

    @Column(name = "destination", nullable = false)
    private String destination;

    @Column(nullable = false)
    private String status = "Requested"; // Requested, Assigned, Dispatched, On the Way, Arrived, Completed, Cancelled

    @Column(name = "booking_time", nullable = false, updatable = false)
    private LocalDateTime bookingTime;

    @PrePersist
    protected void onCreate() {
        if (this.bookingTime == null) {
            this.bookingTime = LocalDateTime.now();
        }
    }
}
