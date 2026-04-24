package com.hms.Backend.pharmacist.dto;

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

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getPharmacistCode() {
        return pharmacistCode;
    }

    public void setPharmacistCode(String pharmacistCode) {
        this.pharmacistCode = pharmacistCode;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getEmailAddress() {
        return emailAddress;
    }

    public void setEmailAddress(String emailAddress) {
        this.emailAddress = emailAddress;
    }

    public String getLicenseNumber() {
        return licenseNumber;
    }

    public void setLicenseNumber(String licenseNumber) {
        this.licenseNumber = licenseNumber;
    }

    public String getProfilePicture() {
        return profilePicture;
    }

    public void setProfilePicture(String profilePicture) {
        this.profilePicture = profilePicture;
    }

    public Boolean getNotifStockAlerts() {
        return notifStockAlerts;
    }

    public void setNotifStockAlerts(Boolean notifStockAlerts) {
        this.notifStockAlerts = notifStockAlerts;
    }

    public Boolean getNotifPrescriptionQueue() {
        return notifPrescriptionQueue;
    }

    public void setNotifPrescriptionQueue(Boolean notifPrescriptionQueue) {
        this.notifPrescriptionQueue = notifPrescriptionQueue;
    }

    public Boolean getNotifSound() {
        return notifSound;
    }

    public void setNotifSound(Boolean notifSound) {
        this.notifSound = notifSound;
    }

    public Integer getSessionTimeout() {
        return sessionTimeout;
    }

    public void setSessionTimeout(Integer sessionTimeout) {
        this.sessionTimeout = sessionTimeout;
    }

    public Boolean getTwoFactor() {
        return twoFactor;
    }

    public void setTwoFactor(Boolean twoFactor) {
        this.twoFactor = twoFactor;
    }

    public String getReadNotificationIds() {
        return readNotificationIds;
    }

    public void setReadNotificationIds(String readNotificationIds) {
        this.readNotificationIds = readNotificationIds;
    }
}
