package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "ambulance_bookings")
@Getter
@Setter
@NoArgsConstructor
public class AmbulanceBooking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_name", nullable = false)
    private String patientName;

    @Column(name = "booking_id")
    private String bookingId;

    @Column(name = "pickup_location", nullable = false)
    private String pickupLocation;

    @Column(name = "destination", nullable = false)
    private String destination;

    @Column(name = "emergency_level")
    private String emergencyLevel; // Normal, Urgent, Critical

    @Column(name = "ambulance_type")
    private String ambulanceType; // ALS, BLS, etc.

    @Column(name = "requested_by")
    private String requestedBy; // Receptionist, Emergency (A&E), Admin

    @Column(name = "contact_number", nullable = false)
    private String contactNumber;

    @Column(name = "booking_time", nullable = false)
    private LocalDateTime bookingTime;

    @Column(name = "scheduled_time")
    private LocalDateTime scheduledTime;

    @Column(name = "vehicle_id")
    private Long vehicleId;

    @Column(name = "driver_id")
    private Long driverId;

    @ManyToOne
    @JoinColumn(name = "vehicle_id", insertable = false, updatable = false)
    private AmbulanceVehicle vehicle;

    @ManyToOne
    @JoinColumn(name = "driver_id", insertable = false, updatable = false)
    private AmbulanceDriver driver;

    @Column(nullable = false)
    private String status = "Requested"; // Requested, Assigned, Dispatched, On the Way, Arrived, Completed, Cancelled

    @Column(name = "cancellation_reason")
    private String cancellationReason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (this.bookingTime == null) {
            this.bookingTime = LocalDateTime.now();
        }
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
