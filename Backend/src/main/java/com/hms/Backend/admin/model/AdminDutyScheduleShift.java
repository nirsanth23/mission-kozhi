package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "admin_duty_schedule_shift")
@Getter
@Setter
public class AdminDutyScheduleShift {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "unit_id", nullable = false)
    @JsonIgnore
    private AdminDutyScheduleUnit unit;

    @Column(name = "shift_label", nullable = false, length = 120)
    private String shiftLabel;

    @Column(name = "start_time", length = 30)
    private String startTime;

    @Column(name = "end_time", length = 30)
    private String endTime;

    @Column(name = "display_order")
    private Integer displayOrder = 0;

    @Column(name = "room_name", length = 120)
    private String roomName;

    @Column(name = "active_days", length = 100)
    private String activeDays;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "shift", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AdminDutyShiftAssignment> assignments = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }





























    public void setAssignments(List<AdminDutyShiftAssignment> assignments) {
        this.assignments = assignments;
        for (AdminDutyShiftAssignment assignment : assignments) {
            assignment.setShift(this);
        }
    }
}
