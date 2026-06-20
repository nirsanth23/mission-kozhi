package com.hms.Backend.receptionist.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DoctorScheduleDto {
    private Long id;
    private String doctorId;
    private String name;
    private String specialization;
    private String qualifications;
    private String profilePic;
    private LocalDate date;
    private String roomNumber;
    private String wardUnit;
    private Integer availableSlots;
    private String availableSlotsRange;
    private Integer unavailableSlots;
    private String unavailableSlotsRange;
    private String nextAvailableTime;
    private String nextAvailableDate;
    private Integer todaysAppointments;
    private String status; // "Available", "Fully Booked", "On Leave", "Unavailable"
    private String notes;
    private String email;
    private String phone;
    private String phoneCode;
    private String nic;
    private String dob;
    private String licenseNumber;
    private String bio;
    private java.util.List<java.util.Map<String, Object>> dutySlots;
}
