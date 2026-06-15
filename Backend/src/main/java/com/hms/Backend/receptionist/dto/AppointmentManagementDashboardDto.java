package com.hms.Backend.receptionist.dto;

import com.hms.Backend.receptionist.model.PatientAppointment;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
public class AppointmentManagementDashboardDto {

    private List<PatientAppointment> todayAppointments;
    private List<PatientAppointment> allAppointments;
    private List<DoctorStatusDto> onDutyDoctors;
    private QueueStatusDto queueStatus;
    private List<AlertDto> schedulingAlerts;

    @Data
    public static class DoctorStatusDto {
        private Long id;
        private String name;
        private String specialization;
        private String roomNumber;
        private String status; // "Available", "Busy", "Offline"
        private String profilePic;
        private int todaysAppointments;
    }

    @Data
    public static class QueueStatusDto {
        private int waitingCount;
        private int checkedInCount;
        private int scheduledCount;
        private double efficiencyPct;
    }

    @Data
    public static class AlertDto {
        private String type;   // "conflict", "cancelled", "info"
        private String title;
        private String message;
    }
}
