package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "outpatient_room_assignment")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class OutpatientRoomAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_id", nullable = false)
    private Long roomId; // FK to Room/Outpatient Room

    @Column(name = "room_name", nullable = false)
    private String roomName; // e.g., "OPD Room 1", "Consultation Room A"

    @Column(name = "doctor_id", nullable = false, length = 80)
    private String doctorId; // e.g., HMS-DOC-001

    @Column(name = "doctor_name", nullable = false)
    private String doctorName;

    @Column(name = "nurse_id", nullable = false, length = 80)
    private String nurseId; // e.g., HMS-NUR-001

    @Column(name = "nurse_name", nullable = false)
    private String nurseName;

    @Column(name = "assignment_date", nullable = false)
    private LocalDate assignmentDate;

    @Column(name = "shift_id")
    private Long shiftId;

    @Column(name = "shift_label")
    private String shiftLabel; // e.g., "Morning", "Evening"

    @Column(name = "status", length = 50)
    private String status = "Active"; // Active, Completed, Cancelled

    @Column(name = "remarks", columnDefinition = "TEXT")
    private String remarks;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "created_by", length = 80)
    private String createdBy; // Admin who created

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
