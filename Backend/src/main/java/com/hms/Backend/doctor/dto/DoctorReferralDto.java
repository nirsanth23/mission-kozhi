package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.time.LocalDateTime;

// Represents an official patient referral between two doctors.
@Data
public class DoctorReferralDto {

    private Long id;
    private String patientCode;
    private String patientName;
    private String referredByDoctorCode;
    private String referredByDoctorName;
    private String referredToDoctorCode;
    private String referredToDoctorName;
    private Long visitId;
    private String notes;
    private String status;
    private Boolean seenByReceiver;
    private LocalDateTime seenAt;
    private LocalDateTime createdAt;



































}
