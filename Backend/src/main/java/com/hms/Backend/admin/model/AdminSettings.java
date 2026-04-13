package com.hms.Backend.admin.model;

public class AdminSettings {

    private String hospitalName;
    private String supportEmail;
    private String supportPhone;
    private String timezone;

    public AdminSettings() {
    }

    public AdminSettings(String hospitalName, String supportEmail, String supportPhone, String timezone) {
        this.hospitalName = hospitalName;
        this.supportEmail = supportEmail;
        this.supportPhone = supportPhone;
        this.timezone = timezone;
    }

    public String getHospitalName() {
        return hospitalName;
    }

    public void setHospitalName(String hospitalName) {
        this.hospitalName = hospitalName;
    }

    public String getSupportEmail() {
        return supportEmail;
    }

    public void setSupportEmail(String supportEmail) {
        this.supportEmail = supportEmail;
    }

    public String getSupportPhone() {
        return supportPhone;
    }

    public void setSupportPhone(String supportPhone) {
        this.supportPhone = supportPhone;
    }

    public String getTimezone() {
        return timezone;
    }

    public void setTimezone(String timezone) {
        this.timezone = timezone;
    }
}
