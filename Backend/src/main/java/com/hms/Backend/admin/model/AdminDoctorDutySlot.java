package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * This class represents a specific time window (e.g., 10:00 AM to 11:00 AM) 
 * within a doctor's working day.
 */
@Entity
@Table(name = "admin_doctor_duty_slot")
@Getter
@Setter
public class AdminDoctorDutySlot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "duty_day_id", nullable = false)
    @JsonIgnore
    private AdminDoctorDutyDay dutyDay;

    @Column(name = "start_time", nullable = false, length = 20)
    private String startTime;

    @Column(name = "end_time", nullable = false, length = 20)
    private String endTime;

    @Column(name = "max_slots")
    private Integer maxSlots = 10;

    @Column(name = "active")
    private Boolean active = true;














    public Boolean getActive() {
        return active != null ? active : true;
    }

}
