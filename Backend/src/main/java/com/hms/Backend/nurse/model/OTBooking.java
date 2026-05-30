package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "ot_bookings")
@Data
public class OTBooking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id")
    private String patientId;

    @Column(name = "patient_name")
    private String patientName;

    private String gender;
    private Integer age;

    @Column(name = "blood_group")
    private String bloodGroup;

    private String allergies;
    private String contact;

    @Column(name = "operation_date")
    private String operationDate;

    @Column(name = "procedure_name")
    private String procedureName;

    @Column(name = "surgeon_name")
    private String surgeonName;

    @Column(name = "theater_location")
    private String theaterLocation;

    @Column(name = "operation_status")
    private String operationStatus = "Scheduled";

    @Column(name = "anesthesiologist_name")
    private String anesthesiologistName;

    private String anaesthesia;

    @Column(name = "start_time")
    private String startTime;

    @Column(name = "end_time")
    private String endTime;

    @Column(length = 2000)
    private String remarks;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
