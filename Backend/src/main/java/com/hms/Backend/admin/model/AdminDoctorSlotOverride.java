package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;
import java.time.LocalDate;

/**
 * This class is used for temporary changes to a doctor's schedule on a specific date.
 * For example, if a doctor is normally available on Mondays, but is on leave 
 * for one specific Monday.
 */
@Entity
@Table(name = "admin_doctor_slot_override")
@Getter
@Setter
public class AdminDoctorSlotOverride {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "doctor_name", nullable = false)
    private String doctorName;

    @Column(name = "specialization")
    private String specialization;

    @Column(name = "override_date", nullable = false)
    private LocalDate overrideDate;

    @Column(name = "start_time", nullable = false, length = 20)
    private String startTime;

    @Column(name = "end_time", nullable = false, length = 20)
    private String endTime;

    @Column(name = "is_off", nullable = false)
    private Boolean isOff = true;



















}
