package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/admin/notifications")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174"})
public class AdminNotificationController {

    @Autowired
    private AdminNotificationRepository notificationRepository;

    @GetMapping
    public List<AdminNotification> getAllNotifications() {
        return notificationRepository.findAllByOrderByCreatedAtDesc();
    }

    @PostMapping
    public ResponseEntity<AdminNotification> createNotification(@RequestBody AdminNotification notification) {
        if (notification.getCreatedAt() == null) {
            notification.setCreatedAt(java.time.LocalDateTime.now());
        }
        AdminNotification saved = notificationRepository.save(notification);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/unread")
    public List<AdminNotification> getUnreadNotifications() {
        return notificationRepository.findByIsReadOrderByCreatedAtDesc(false);
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<?> markAsRead(@PathVariable Long id) {
        return notificationRepository.findById(id)
            .map(notif -> {
                notif.setRead(true);
                notificationRepository.save(notif);
                return ResponseEntity.ok().build();
            })
            .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteNotification(@PathVariable Long id) {
        notificationRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }
}
