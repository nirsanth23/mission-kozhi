package com.hms.Backend.doctor.controller;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.CrossOrigin;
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

@RestController
@RequestMapping("/api/doctor/notifications")
@CrossOrigin(originPatterns = "http://localhost:*")
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorNotificationController {

    private final DoctorNotificationService doctorNotificationService;

    public DoctorNotificationController(DoctorNotificationService doctorNotificationService) {
        this.doctorNotificationService = doctorNotificationService;
    }

    @GetMapping
    public List<DoctorNotificationDto> getNotifications() {
        return doctorNotificationService.getNotifications();
    }

    @PostMapping
    public DoctorNotificationDto createNotification(@RequestBody DoctorNotificationDto payload) {
        return doctorNotificationService.createNotification(payload);
    }

    @PatchMapping("/{id}/read")
    public DoctorNotificationDto markAsRead(@PathVariable Long id) {
        return doctorNotificationService.markAsRead(id);
    }

    @DeleteMapping("/{id}")
    public void deleteNotification(@PathVariable Long id) {
        doctorNotificationService.deleteNotification(id);
    }
}