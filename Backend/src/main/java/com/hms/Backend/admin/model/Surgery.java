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

    @Column(name = "patient_id", nullable = false, length = 80)
    private String patientId;

    @Column(name = "patient_name", nullable = false, length = 150)
    private String patientName;

    @Column(name = "doctor_id", nullable = true, length = 80)
    private String doctorId;

    @Column(name = "doctor_name", nullable = true, length = 150)
    private String doctorName;

    @Column(name = "procedure_name", nullable = false, length = 200)
    private String procedureName;

    @Column(name = "case_priority", nullable = true, length = 30)
    private String casePriority = "Elective"; // "Elective", "Emergency"

    @Column(name = "surgery_date", nullable = false)
    private LocalDate surgeryDate;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime; // Start Time + Estimate Duration

    @Column(name = "primary_diagnosis", columnDefinition = "TEXT")
    private String primaryDiagnosis;

    @Column(name = "pre_op_instructions", columnDefinition = "TEXT")
    private String preOpInstructions;

    @Column(name = "ot_room", nullable = false, length = 80)
    private String otRoom; // Operating Theatre Room

    @Column(name = "status", nullable = false, length = 30)
    private String status = "Scheduled"; // "Scheduled", "In Progress", "Completed", "Cancelled"

    @Column(name = "actual_start_time")
    private LocalDateTime actualStartTime;

    @Column(name = "actual_end_time")
    private LocalDateTime actualEndTime;

    @Column(name = "total_duration", length = 20)
    private String totalDuration;

    @Column(name = "observation_notes", columnDefinition = "TEXT")
    private String observationNotes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = "Scheduled";
        }
        if (this.casePriority == null) {
            this.casePriority = "Elective";
        }
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
