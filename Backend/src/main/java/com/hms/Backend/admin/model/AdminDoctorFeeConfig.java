package com.hms.Backend.admin.model;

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

    @OneToMany(mappedBy = "feeConfig", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AdminDoctorDutyDay> dutyDays = new ArrayList<>();

    @PrePersist
    @PreUpdate
    private void touchTimestamp() {
        this.updatedAt = LocalDateTime.now();
    }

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

    public BigDecimal getConsultationFee() {
        return consultationFee;
    }

    public void setConsultationFee(BigDecimal consultationFee) {
        this.consultationFee = consultationFee;
    }

    public BigDecimal getFollowUpFee() {
        return followUpFee;
    }

    public void setFollowUpFee(BigDecimal followUpFee) {
        this.followUpFee = followUpFee;
    }

    public BigDecimal getEmergencyFee() {
        return emergencyFee;
    }

    public void setEmergencyFee(BigDecimal emergencyFee) {
        this.emergencyFee = emergencyFee;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public List<AdminDoctorDutyDay> getDutyDays() {
        return dutyDays;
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
