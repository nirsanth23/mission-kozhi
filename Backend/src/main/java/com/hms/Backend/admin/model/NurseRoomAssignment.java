package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_room_assignment")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class NurseRoomAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nurse_id", nullable = false, length = 80)
    private String nurseId; // e.g., HMS-NUR-001

    @Column(name = "room_id", nullable = false)
    private Long roomId; // FK to Room (if exists) or store room details

    @Column(name = "room_number", nullable = false, length = 50)
    private String roomNumber;

    @Column(name = "ward_unit", nullable = false, length = 100)
    private String wardUnit; // Ward name

    @Column(name = "start_date", nullable = true)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate; // Nullable if discharge date is unknown

    @Column(name = "shift_id")
    private Long shiftId; // FK to AdminDutyScheduleShift

    @Column(name = "shift_label", length = 100)
    private String shiftLabel; // e.g., "Morning Shift", "Evening Shift"

    @Column(name = "work_type", length = 100)
    private String workType; // e.g., "General Care", "ICU Monitoring", "Post-Surgery"

    @Column(name = "assignment_category", length = 100)
    private String assignmentCategory = "Inpatient"; // Inpatient, OPD, Dressing, Injection, Consultant

    @Column(name = "doctor_id", length = 80)
    private String doctorId; // Required if category is 'Consultant'

    @Column(name = "status", length = 50)
    private String status = "Active"; // Active, Completed, Cancelled

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "created_by", length = 80)
    private String createdBy; // Admin who created this assignment

    @Column(name = "assignment_date", nullable = false)
    private LocalDate assignmentDate;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.assignmentDate == null) {
            this.assignmentDate = this.startDate;
        }
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
