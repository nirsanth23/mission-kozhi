package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "operation_theatre_assignment")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class OperationTheatreAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ot_id", nullable = false)
    private Long otId;

    @Column(name = "ot_name", nullable = false)
    private String otName; // e.g., "OT 1", "Operation Theatre A"

    @Column(name = "staff_type", nullable = false)
    private String staffType; // "Nurse", "Technician", "Anesthesist"

    @Column(name = "staff_id", nullable = false, length = 80)
    private String staffId; // e.g., HMS-NUR-001

    @Column(name = "staff_name", nullable = false)
    private String staffName;

    @Column(name = "assignment_date", nullable = false)
    private LocalDate assignmentDate;

    @Column(name = "shift_id")
    private Long shiftId;

    @Column(name = "shift_label")
    private String shiftLabel;

    @Column(name = "work_role", nullable = false)
    private String workRole; // e.g., "Surgical Nurse", "Anesthesia Support", "Instrument Nurse"

    @Column(name = "status", length = 50)
    private String status = "Active"; // Active, Completed, Cancelled

    @Column(name = "remarks", columnDefinition = "TEXT")
    private String remarks;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "created_by", length = 80)
    private String createdBy;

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
