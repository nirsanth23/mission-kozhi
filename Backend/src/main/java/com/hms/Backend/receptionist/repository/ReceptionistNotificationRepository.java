package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.ReceptionistNotification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReceptionistNotificationRepository extends JpaRepository<ReceptionistNotification, Long> {
    List<ReceptionistNotification> findAllByOrderByCreatedAtDesc();
    List<ReceptionistNotification> findByIsReadOrderByCreatedAtDesc(boolean isRead);
    long countByIsRead(boolean isRead);
}
