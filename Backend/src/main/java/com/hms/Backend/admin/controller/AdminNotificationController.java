package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Collections;
import java.util.List;

@RestController
@RequestMapping("/api/admin/notifications")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174"})
public class AdminNotificationController {

    @Autowired
    private AdminNotificationRepository notificationRepository;

    @GetMapping
    public List<AdminNotification> getAllNotifications() {
        try {
            return notificationRepository.findAllByOrderByCreatedAtDesc();
        } catch (Exception ex) {
            System.err.println("Failed to load admin notifications: " + ex.getMessage());
            return Collections.emptyList();
        }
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
        try {
            return notificationRepository.findByIsReadOrderByCreatedAtDesc(false);
        } catch (Exception ex) {
            System.err.println("Failed to load unread admin notifications: " + ex.getMessage());
            return Collections.emptyList();
        }
    }

    @PutMapping("/mark-all-read")
    public ResponseEntity<?> markAllAsRead() {
        try {
            List<AdminNotification> unread = notificationRepository.findByIsReadOrderByCreatedAtDesc(false);
            for (AdminNotification n : unread) {
                n.setRead(true);
            }
            notificationRepository.saveAll(unread);
            return ResponseEntity.ok().build();
        } catch (Exception ex) {
            System.err.println("Failed to mark all notifications read: " + ex.getMessage());
            return ResponseEntity.internalServerError().body(ex.getMessage());
        }
    }

    @PutMapping("/mark-read-by-keyword")
    public ResponseEntity<?> markReadByKeyword(@RequestParam String keyword) {
        try {
            if (keyword == null || keyword.trim().isEmpty()) {
                return ResponseEntity.ok().build();
            }
            List<AdminNotification> unread = notificationRepository.findByIsReadOrderByCreatedAtDesc(false);
            String lower = keyword.trim().toLowerCase();
            List<AdminNotification> toUpdate = unread.stream()
                .filter(n -> (n.getTitle() != null && n.getTitle().toLowerCase().contains(lower)) ||
                             (n.getMessage() != null && n.getMessage().toLowerCase().contains(lower)) ||
                             (n.getRelatedUserId() != null && n.getRelatedUserId().toLowerCase().contains(lower)))
                .peek(n -> n.setRead(true))
                .toList();
            if (!toUpdate.isEmpty()) {
                notificationRepository.saveAll(toUpdate);
            }
            return ResponseEntity.ok().build();
        } catch (Exception ex) {
            System.err.println("Failed to mark notifications read by keyword: " + ex.getMessage());
            return ResponseEntity.internalServerError().body(ex.getMessage());
        }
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
