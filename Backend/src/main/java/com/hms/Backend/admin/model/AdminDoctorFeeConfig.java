package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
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
import jakarta.persistence.UniqueConstraint;

/**
 * This class stores the basic fee settings for a doctor, 
 * including consultation, follow-up, and emergency fees.
 * It also links to the doctor's weekly duty schedule.
 */
@Entity
@Table(
    name = "admin_doctor_fee_config",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_admin_doctor_fee_doctor_specialization",
        columnNames = {"doctor_name", "specialization"}
    )
)
@Getter
@Setter
public class AdminDoctorFeeConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "doctor_name", nullable = false, length = 120)
    private String doctorName;

    @Column(name = "specialization", nullable = false, length = 80)
    private String specialization;

    @Column(name = "consultation_fee", nullable = false, precision = 12, scale = 2)
    private BigDecimal consultationFee;

    @Column(name = "follow_up_fee", nullable = false, precision = 12, scale = 2)
    private BigDecimal followUpFee;

    @Column(name = "emergency_fee", nullable = false, precision = 12, scale = 2)
    private BigDecimal emergencyFee;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "room_number", length = 50)
    private String roomNumber;

    @OneToMany(mappedBy = "feeConfig", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AdminDoctorDutyDay> dutyDays = new ArrayList<>();

    @PrePersist
    @PreUpdate
    private void touchTimestamp() {
        this.updatedAt = LocalDateTime.now();
    }





















    public void setDutyDays(List<AdminDoctorDutyDay> dutyDays) {
        if (this.dutyDays == null) {
            this.dutyDays = new ArrayList<>();
        }
        this.dutyDays.clear();
        if (dutyDays != null) {
            this.dutyDays.addAll(dutyDays);
            for (AdminDoctorDutyDay day : this.dutyDays) {
                day.setFeeConfig(this);
            }
        }
    }
}
