package com.hms.Backend.receptionist.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "receptionist_notifications")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReceptionistNotification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String message;

    // Types: "LAB_REQUEST", "DOCTOR_SCHEDULE", "AMBULANCE_VEHICLE", "AMBULANCE_DRIVER", "APPOINTMENT", "GENERAL"
    @Column(nullable = false)
    private String type;

    private String link;

    @Builder.Default
    private boolean isRead = false;

    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }
}
