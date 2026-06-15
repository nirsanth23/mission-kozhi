package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.dto.AppointmentManagementDashboardDto;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.service.AppointmentManagementService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller for the Appointment Management dashboard page.
 * Provides composed data endpoints for the frontend management view.
 */
@RestController
@RequestMapping("/api/appointment-management")
public class AppointmentManagementController {

    @Autowired
    private AppointmentManagementService appointmentManagementService;

    /**
     * GET /api/appointment-management/dashboard
     * Returns the full dashboard payload: appointments, doctors, queue status, alerts.
     *
     * @param date Optional date filter (yyyy-MM-dd). Defaults to today.
     * @param dept Optional department/specialization filter.
     */
    @GetMapping("/dashboard")
    public ResponseEntity<AppointmentManagementDashboardDto> getDashboard(
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String dept) {
        AppointmentManagementDashboardDto dashboard =
                appointmentManagementService.getDashboard(date, dept);
        return ResponseEntity.ok(dashboard);
    }

    /**
     * GET /api/appointment-management/appointments
     * Returns a filtered list of appointments.
     *
     * @param date   Optional date filter (yyyy-MM-dd).
     * @param status Optional status filter (Scheduled, Confirmed, Checked In, Cancelled).
     */
    @GetMapping("/appointments")
    public ResponseEntity<List<PatientAppointment>> getAppointments(
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String status) {
        List<PatientAppointment> appointments =
                appointmentManagementService.getFilteredAppointments(date, status);
        return ResponseEntity.ok(appointments);
    }
}
