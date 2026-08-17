package com.hms.Backend.doctor.dto;

import lombok.Data;

// Holds the personal profile and settings for the logged-in doctor.
@Data
public class DoctorProfileDto {
    private Long id;
    private String doctorCode;
    private String fullName;
    private String specialization;
    private String phoneNumber;
    private String emailAddress;
    private String qualifications;
    private String bio;
    private String profilePicture;
    private Boolean active;
    private String wardNumber;
    private String consultationRoom;
    private Boolean mfaEnabled;

    public DoctorProfileDto() {}

    public DoctorProfileDto(Long id, String doctorCode, String fullName, String specialization,
                           String phoneNumber, String emailAddress) {
        this.id = id;
        this.doctorCode = doctorCode;
        this.fullName = fullName;
        this.specialization = specialization;
        this.phoneNumber = phoneNumber;
        this.emailAddress = emailAddress;
    }

    // Getters and Setters





























}
