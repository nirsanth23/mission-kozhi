package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_tasks")
@Data
public class NurseTask {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nurse_id", nullable = false)
    private String nurseId;

    @Column(name = "task_time", nullable = false)
    private String taskTime;

    @Column(nullable = false)
    private String title;

    private String subtitle;

    @Column(nullable = false)
    private Boolean completed = false;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
