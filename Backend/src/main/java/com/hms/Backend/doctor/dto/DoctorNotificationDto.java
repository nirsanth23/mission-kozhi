package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.time.LocalDateTime;

// Represents an alert or message sent to the doctor.
@Data
public class DoctorNotificationDto {

    private Long id;
    private String doctorId;
    private String doctorName;
    private String unitName;
    private java.time.LocalDate weekStartDate;
    private String title;
    private String message;
    private String type;
    private Boolean read;
    private LocalDateTime createdAt;

    public DoctorNotificationDto() {
    }
















}