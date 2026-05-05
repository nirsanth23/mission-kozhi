package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "lab_assignment")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class LabAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "lab_id", nullable = false)
    private Long labId;

    @Column(name = "lab_name", nullable = false)
    private String labName; // e.g., "Main Laboratory", "Blood Bank"

    @Column(name = "staff_type", nullable = false)
    private String staffType; // "Nurse", "Technician", "Lab Assistant"

    @Column(name = "staff_id", nullable = false, length = 80)
    private String staffId; // e.g., HMS-NUR-001 or HMS-LAB-001

    @Column(name = "staff_name", nullable = false)
    private String staffName;

    @Column(name = "assignment_date", nullable = false)
    private LocalDate assignmentDate;

    @Column(name = "shift_id")
    private Long shiftId;

    @Column(name = "shift_label")
    private String shiftLabel; // e.g., "Morning", "Evening"

    @Column(name = "work_role", nullable = false)
    private String workRole; // e.g., "Sample Collection", "Sample Processing", "Report Verification"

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
