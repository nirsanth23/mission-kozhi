package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.ReceptionistNotification;
import com.hms.Backend.receptionist.repository.ReceptionistNotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ReceptionistNotificationService {

    private final ReceptionistNotificationRepository notificationRepository;

    public List<ReceptionistNotification> getAllNotifications() {
        return notificationRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<ReceptionistNotification> getUnreadNotifications() {
        return notificationRepository.findByIsReadOrderByCreatedAtDesc(false);
    }

    public long getUnreadCount() {
        return notificationRepository.countByIsRead(false);
    }

    @Transactional
    public ReceptionistNotification createNotification(String title, String message, String type, String link) {
        ReceptionistNotification notif = ReceptionistNotification.builder()
                .title(title)
                .message(message)
                .type(type != null ? type : "GENERAL")
                .link(link)
                .isRead(false)
                .createdAt(LocalDateTime.now())
                .build();
        return notificationRepository.save(notif);
    }

    @Transactional
    public Optional<ReceptionistNotification> markAsRead(Long id) {
        return notificationRepository.findById(id).map(notif -> {
            notif.setRead(true);
            return notificationRepository.save(notif);
        });
    }

    @Transactional
    public void markAllAsRead() {
        List<ReceptionistNotification> unread = notificationRepository.findByIsReadOrderByCreatedAtDesc(false);
        for (ReceptionistNotification notif : unread) {
            notif.setRead(true);
        }
        notificationRepository.saveAll(unread);
    }

    @Transactional
    public boolean deleteNotification(Long id) {
        if (notificationRepository.existsById(id)) {
            notificationRepository.deleteById(id);
            return true;
        }
        return false;
    }
}
