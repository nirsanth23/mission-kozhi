package com.hms.Backend.doctor.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "dressing_requests")
@Getter
@Setter
public class DressingRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "request_id", nullable = false, unique = true, length = 50)
    private String requestId;

    @Column(name = "patient_id", nullable = false, length = 50)
    private String patientId;

    @Column(name = "patient_name", nullable = false, length = 150)
    private String patientName;

    @Column(name = "doctor_id", nullable = true, length = 50)
    private String doctorId;

    @Column(name = "doctor_name", nullable = true, length = 150)
    private String doctorName;

    @Column(name = "dressing_room_id", nullable = true)
    private Long dressingRoomId;

    @Column(name = "dressing_room_number", nullable = true)
    private Integer dressingRoomNumber;

    @Column(name = "dressing_room_name", nullable = true, length = 150)
    private String dressingRoomName;

    @Column(name = "dressing_type", nullable = false, length = 150)
    private String dressingType;

    @Column(name = "frequency", nullable = false, length = 50)
    private String frequency;

    @Column(name = "instructions", columnDefinition = "TEXT")
    private String instructions;

    @Column(name = "diagnosis", columnDefinition = "TEXT")
    private String diagnosis;

    @Column(name = "status", nullable = false, length = 50)
    private String status;

    @Column(name = "accepted_by_id", length = 50)
    private String acceptedById;

    @Column(name = "accepted_at")
    private LocalDateTime acceptedAt;

    @Column(name = "completed_by_id", length = 50)
    private String completedById;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (requestId == null) {
            requestId = "DRS-" + (10000 + (int)(Math.random() * 90000));
        }
        if (status == null) {
            status = "Pending";
        }
    }
}
