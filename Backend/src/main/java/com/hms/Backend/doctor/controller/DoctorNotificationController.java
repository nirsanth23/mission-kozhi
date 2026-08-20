package com.hms.Backend.doctor.controller;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.doctor.dto.DoctorNotificationDto;
import com.hms.Backend.doctor.service.DoctorNotificationService;

// Provides external API access to fetch notifications and mark them as read.
@RestController
@RequestMapping("/api/doctor/notifications")
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorNotificationController {

    private final DoctorNotificationService doctorNotificationService;

    public DoctorNotificationController(DoctorNotificationService doctorNotificationService) {
        this.doctorNotificationService = doctorNotificationService;
    }

    @GetMapping
    // Retrieves a complete list of notifications from the system
    public List<DoctorNotificationDto> getNotifications(
        @org.springframework.web.bind.annotation.RequestParam(required = false) String doctorName,
        @org.springframework.web.bind.annotation.RequestParam(required = false) String doctorId
    ) {
        return doctorNotificationService.getNotifications(doctorName, doctorId);
    }

    @PostMapping
    // Sets up and registers a brand new notification into the database
    public DoctorNotificationDto createNotification(@RequestBody DoctorNotificationDto payload) {
        return doctorNotificationService.createNotification(payload);
    }

    @PatchMapping("/{id}/read")
    // Handles the business logic to mark the as read
    public DoctorNotificationDto markAsRead(@PathVariable Long id) {
        return doctorNotificationService.markAsRead(id);
    }

    @DeleteMapping("/{id}")
    // Safely removes the notification to keep the system clean
    public void deleteNotification(@PathVariable Long id) {
        doctorNotificationService.deleteNotification(id);
    }
}
