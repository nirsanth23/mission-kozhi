package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "admin_duty_schedule_week")
@Getter
@Setter
public class AdminDutyScheduleWeek {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "staff_type", nullable = false, length = 50)
    private String staffType;

    @Column(name = "week_start_date")
    private LocalDate weekStartDate;

    @Column(name = "week_end_date")
    private LocalDate weekEndDate;

    @Column(name = "status", length = 30)
    private String status = "Draft";
    
    @Column(name = "main_category", length = 50)
    private String mainCategory;

    @Column(name = "opd_type", length = 50)
    private String opdType;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "scheduleWeek", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AdminDutyScheduleUnit> units = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }


























    public void setUnits(List<AdminDutyScheduleUnit> units) {
        this.units = units;
        for (AdminDutyScheduleUnit unit : units) {
            unit.setScheduleWeek(this);
        }
    }
}
