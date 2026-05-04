package com.hms.Backend.admin.model;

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
import jakarta.persistence.Table;

/**
 * This class represents a single day of the week (like Monday or Tuesday) 
 * in a doctor's regular duty schedule. 
 * It contains the specific time slots where the doctor is available.
 */
@Entity
@Table(name = "admin_doctor_duty_day")
public class AdminDoctorDutyDay {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "fee_config_id", nullable = false)
    @JsonIgnore
    private AdminDoctorFeeConfig feeConfig;

    @Column(name = "day_of_week", nullable = false, length = 20)
    private String dayOfWeek;

    @Column(name = "is_active", nullable = false)
    private boolean active;

    @Column(name = "is_off_duty", nullable = false)
    private boolean offDuty;

    @OneToMany(mappedBy = "dutyDay", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AdminDoctorDutySlot> slots = new ArrayList<>();

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public AdminDoctorFeeConfig getFeeConfig() {
        return feeConfig;
    }

    public void setFeeConfig(AdminDoctorFeeConfig feeConfig) {
        this.feeConfig = feeConfig;
    }

    public String getDayOfWeek() {
        return dayOfWeek;
    }

    public void setDayOfWeek(String dayOfWeek) {
        this.dayOfWeek = dayOfWeek;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public boolean isOffDuty() {
        return offDuty;
    }

    public void setOffDuty(boolean offDuty) {
        this.offDuty = offDuty;
    }

    public List<AdminDoctorDutySlot> getSlots() {
        return slots;
    }

    public void setSlots(List<AdminDoctorDutySlot> slots) {
        if (this.slots == null) {
            this.slots = new ArrayList<>();
        }
        this.slots.clear();
        if (slots != null) {
            this.slots.addAll(slots);
            for (AdminDoctorDutySlot slot : this.slots) {
                slot.setDutyDay(this);
            }
        }
    }
}
