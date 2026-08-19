package com.hms.Backend.lab.controller;

import com.hms.Backend.lab.model.LabTechnicianNotification;
import com.hms.Backend.lab.repository.LabTechnicianNotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;

import org.springframework.security.access.prepost.PreAuthorize;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/lab/notifications")
@PreAuthorize("hasRole('LAB_TECHNICIAN')")
public class LabNotificationController {

    @Autowired
    private LabTechnicianNotificationRepository notificationRepository;

    @GetMapping
    public ResponseEntity<List<LabTechnicianNotification>> getNotifications(Authentication authentication) {
        String labTechId = authentication.getName();
        List<LabTechnicianNotification> notifications = notificationRepository
                .findByLabTechIdOrderByCreatedAtDesc(labTechId);
        return ResponseEntity.ok(notifications);
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<?> markAsRead(@PathVariable Long id, Authentication authentication) {
        String labTechId = authentication.getName();
        return notificationRepository.findById(id).map(notification -> {
            if (notification.getLabTechId().equals(labTechId)) {
                notification.setIsRead(true);
                notificationRepository.save(notification);
                return ResponseEntity.ok(Map.of("message", "Marked as read"));
            } else {
                return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
            }
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }
}
