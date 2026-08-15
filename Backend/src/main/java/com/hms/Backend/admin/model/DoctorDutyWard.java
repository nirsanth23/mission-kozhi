package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "doctor_duty_ward")
@Getter
@Setter
public class DoctorDutyWard {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "unit_id", nullable = false, length = 100)
    private String unitId;

    @Column(name = "unit_name", length = 150)
    private String unitName;

    @Column(name = "shift_name", nullable = false, length = 50)
    private String shiftName;

    @Column(name = "start_time", length = 20)
    private String startTime;

    @Column(name = "end_time", length = 20)
    private String endTime;

    @Column(name = "day_index", nullable = false)
    private Integer dayIndex;

    @Column(name = "doctor_id", length = 100)
    private String doctorId;

    @Column(name = "doctor_name", nullable = false, length = 150)
    private String doctorName;

    @Column(name = "specialization", length = 150)
    private String specialization;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PrePersist
    @PreUpdate
    public void applyShiftTimes() {
        if ("Night Shift".equalsIgnoreCase(shiftName)) {
            this.startTime = "12:00 PM";
            this.endTime = "12:00 AM";
        } else {
            this.startTime = "12:00 AM";
            this.endTime = "12:00 PM";
        }
        this.updatedAt = LocalDateTime.now();
    }
}

