package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "admin_settings")
@Getter
@Setter
public class AdminSettings {

    @Id
    private Long id = 1L;

    private String hospitalName;
    private String supportEmail;
    private String supportPhone;
    private String timezone;

    @jakarta.persistence.Column(name = "daily_revenue_target", nullable = true)
    private Double dailyRevenueTarget = 40000.0;

    public Double getDailyRevenueTarget() {
        return dailyRevenueTarget != null ? dailyRevenueTarget : 40000.0;
    }

    public AdminSettings() {
    }

    public AdminSettings(String hospitalName, String supportEmail, String supportPhone, String timezone) {
        this.hospitalName = hospitalName;
        this.supportEmail = supportEmail;
        this.supportPhone = supportPhone;
        this.timezone = timezone;
    }













}
