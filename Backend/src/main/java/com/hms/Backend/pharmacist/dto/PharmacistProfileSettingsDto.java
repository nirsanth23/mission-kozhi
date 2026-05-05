package com.hms.Backend.pharmacist.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class PharmacistProfileSettingsDto {
    private Long id;
    private String pharmacistCode;
    private String fullName;
    private String phoneNumber;
    private String emailAddress;
    private String licenseNumber;
    private String profilePicture;
    private Boolean notifStockAlerts;
    private Boolean notifPrescriptionQueue;
    private Boolean notifSound;
    private Integer sessionTimeout;
    private Boolean twoFactor;
    private String readNotificationIds;
}
