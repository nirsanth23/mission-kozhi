package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import java.time.LocalDate;

/**
 * This class is used for temporary changes to a doctor's schedule on a specific date.
 * For example, if a doctor is normally available on Mondays, but is on leave 
 * for one specific Monday.
 */
@Entity
@Table(name = "admin_doctor_slot_override")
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

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getDoctorName() {
        return doctorName;
    }

    public void setDoctorName(String doctorName) {
        this.doctorName = doctorName;
    }

    public String getSpecialization() {
        return specialization;
    }

    public void setSpecialization(String specialization) {
        this.specialization = specialization;
    }

    public LocalDate getOverrideDate() {
        return overrideDate;
    }

    public void setOverrideDate(LocalDate overrideDate) {
        this.overrideDate = overrideDate;
    }

    public String getStartTime() {
        return startTime;
    }

    public void setStartTime(String startTime) {
        this.startTime = startTime;
    }

    public String getEndTime() {
        return endTime;
    }

    public void setEndTime(String endTime) {
        this.endTime = endTime;
    }

    public Boolean getIsOff() {
        return isOff;
    }

    public void setIsOff(Boolean isOff) {
        this.isOff = isOff;
    }
}
