package com.hms.Backend.receptionist.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "emergency_cases", schema = "public")
@Data
public class EmergencyCase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "case_number", unique = true, nullable = false)
    private String caseNumber;

    @Column(name = "patient_id")
    private String patientId;

    @Column(name = "patient_name", nullable = false)
    private String patientName;

    private Integer age;
    private String gender;

    @Column(nullable = false)
    private String condition; // e.g., "Critical", "Stable", "Serious"

    @Column(name = "arrival_time", nullable = false)
    private LocalDateTime arrivalTime;

    @Column(nullable = false)
    private String status; // e.g., "Waiting", "Triage", "Treated", "Admitted"

    @Column(name = "contact_number")
    private String contactNumber;

    @Column(name = "emergency_type")
    private String emergencyType; // e.g., "Accident", "Medical", "Trauma"

    @Column(columnDefinition = "TEXT")
    private String notes;
}
