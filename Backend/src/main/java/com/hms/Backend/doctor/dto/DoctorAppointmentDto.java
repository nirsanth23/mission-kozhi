package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.time.LocalDateTime;

// Holds the details of a single scheduled appointment for a doctor.
@Data
public class DoctorAppointmentDto {

    private String id;
    private Long patientId;
    private String patientCode;
    private String patientName;
    private String patientNic;
    private String patientMobileNumber;
    private java.time.LocalDate patientDateOfBirth;
    private java.time.LocalDate patientAdmittedOn;
    private String doctorCode;
    private String doctorName;
    private LocalDateTime appointmentDateTime;
    private String appointmentDate;
    private String appointmentTime;
    private String status;
    private String notes;
    private String diagnosis;
    private String department;
    private String consultationType;
    private String priority;

    public DoctorAppointmentDto() {
    }





































}