package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "receptionist_reschedule_cancels")
@Getter
@Setter
public class RescheduleCancel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "appointment_id", nullable = false)
    private String appointmentId;

    @Column(nullable = false)
    private String action; // RESCHEDULE or CANCEL

    @Column(name = "new_date")
    private String newDate;

    @Column(name = "new_time")
    private String newTime;

    @Column(name = "reschedule_notes", length = 1000)
    private String rescheduleNotes;

    @Column(name = "new_doctor_name")
    private String newDoctorName;

    @Column(name = "new_department")
    private String newDepartment;

    @Column(name = "cancellation_reason")
    private String cancellationReason;

    @Column(name = "cancellation_comments", length = 1000)
    private String cancellationComments;

    @Column(name = "notify_patient")
    private Boolean notifyPatient;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public RescheduleCancel() {}
}
