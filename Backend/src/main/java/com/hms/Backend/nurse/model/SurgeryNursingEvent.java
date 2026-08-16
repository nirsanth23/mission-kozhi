package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "surgery_nursing_events")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SurgeryNursingEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "surgery_id", nullable = false)
    private Long surgeryId;

    @Column(name = "nurse_id", nullable = false, length = 80)
    private String nurseId;

    @Column(name = "event_type", nullable = false, length = 100)
    private String eventType;

    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Column(name = "details", columnDefinition = "TEXT")
    private String details;

    @Column(name = "event_time", nullable = false)
    private LocalDateTime eventTime;

    @PrePersist
    public void prePersist() {
        if (this.eventTime == null) {
            this.eventTime = LocalDateTime.now();
        }
    }
}
