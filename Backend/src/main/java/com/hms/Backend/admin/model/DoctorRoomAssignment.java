package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "doctor_room_assignment")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DoctorRoomAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "doctor_id", nullable = false, length = 80)
    private String doctorId; // e.g., HMS-DOC-001

    @Column(name = "room_id", nullable = false)
    private Long roomId;

    @Column(name = "room_number", nullable = false, length = 50)
    private String roomNumber;

    @Column(name = "ward_unit", nullable = false, length = 100)
    private String wardUnit; // Ward name

    @Column(name = "assignment_date", nullable = false)
    private LocalDate assignmentDate;

    @Column(name = "shift_label", length = 100)
    private String shiftLabel; // e.g., "Morning Shift", "Night Shift"

    @Column(name = "work_type", length = 100)
    private String workType; // e.g., "In-charge", "On-call", "Round"

    @Column(name = "status", length = 50)
    private String status = "Active"; // Active, Completed, Cancelled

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
