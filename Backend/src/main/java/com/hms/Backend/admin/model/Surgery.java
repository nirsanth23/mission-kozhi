package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.LocalDateTime;

@Entity
@Table(name = "surgeries")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Surgery {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ot_room", nullable = false, length = 50)
    private String otRoom; // e.g. "OT 01"

    @Column(name = "procedure_name", nullable = false, length = 200)
    private String procedureName; // e.g. "CABG – Dr. Smith"

    @Column(name = "surgeon_name", length = 150)
    private String surgeonName;

    @Column(name = "patient_name", length = 150)
    private String patientName;

    @Column(name = "patient_id", length = 80)
    private String patientId;

    @Column(name = "surgery_date", nullable = false)
    private LocalDate surgeryDate;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(name = "surgery_type", nullable = false, length = 30)
    private String surgeryType; // "scheduled", "emergency"

    @Column(name = "status", nullable = false, length = 30)
    private String status; // "Scheduled", "In Progress", "Completed", "Cancelled"

    @Column(name = "blood_requirement", length = 100)
    private String bloodRequirement;

    @Column(name = "remarks", columnDefinition = "TEXT")
    private String remarks;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
