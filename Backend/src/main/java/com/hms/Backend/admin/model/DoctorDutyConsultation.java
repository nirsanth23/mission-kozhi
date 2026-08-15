package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "doctor_duty_consultation")
@Getter
@Setter
public class DoctorDutyConsultation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String doctorId;
    private String doctorName;
    private String specialization;
    private String assignedRoom;

    private String dayOfWeek;
    private String startTime;
    private String endTime;
    private Integer maxSlots = 20;
    private Boolean isOff = false;

    private LocalDateTime updatedAt = LocalDateTime.now();

    public DoctorDutyConsultation() {}

    @PrePersist
    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
