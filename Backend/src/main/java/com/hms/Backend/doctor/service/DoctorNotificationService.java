package com.hms.Backend.doctor.service;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.Sort;
import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.doctor.dto.DoctorNotificationDto;
import com.hms.Backend.doctor.model.DoctorNotification;
import com.hms.Backend.doctor.repository.DoctorNotificationRepository;

// Sends and retrieves important alerts and updates for the doctor.
@Service
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorNotificationService {

    private final DoctorNotificationRepository doctorNotificationRepository;

    public DoctorNotificationService(DoctorNotificationRepository doctorNotificationRepository) {
        this.doctorNotificationRepository = doctorNotificationRepository;
    }

    @Transactional(readOnly = true)
    // Retrieves notifications with optional filtering by doctorName or doctorId
    public List<DoctorNotificationDto> getNotifications(String doctorName, String doctorId) {
        if (doctorName != null && !doctorName.isBlank()) {
            String cleanName = doctorName.trim().replaceAll("(?i)^Dr\\.\\s*", "");
            return doctorNotificationRepository.findByDoctorNameIgnoreCaseOrderByCreatedAtDesc(cleanName)
                .stream()
                .map(this::toDto)
                .toList();
        }
        if (doctorId != null && !doctorId.isBlank()) {
            return doctorNotificationRepository.findByDoctorIdOrderByCreatedAtDesc(doctorId.trim())
                .stream()
                .map(this::toDto)
                .toList();
        }
        return doctorNotificationRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
            .stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    // Sets up and registers a brand new notification into the database
    public DoctorNotificationDto createNotification(DoctorNotificationDto payload) {
        if (payload == null || payload.getTitle() == null || payload.getTitle().isBlank() || payload.getMessage() == null || payload.getMessage().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Notification title and message are required");
        }

        DoctorNotification notification = new DoctorNotification();
        notification.setDoctorId(payload.getDoctorId());
        notification.setDoctorName(payload.getDoctorName());
        notification.setUnitName(payload.getUnitName());
        notification.setWeekStartDate(payload.getWeekStartDate());
        notification.setTitle(payload.getTitle().trim());
        notification.setMessage(payload.getMessage().trim());
        notification.setType(normalizeType(payload.getType()));
        notification.setRead(payload.getRead());
        return toDto(doctorNotificationRepository.save(notification));
    }

    @Transactional
    // Handles the business logic to mark the as read
    public DoctorNotificationDto markAsRead(Long id) {
        DoctorNotification notification = findOrThrow(id);
        notification.setRead(Boolean.TRUE);
        return toDto(doctorNotificationRepository.save(notification));
    }

    @Transactional
    // Safely removes the notification to keep the system clean
    public void deleteNotification(Long id) {
        doctorNotificationRepository.delete(findOrThrow(id));
    }

    private DoctorNotification findOrThrow(Long id) {
        return doctorNotificationRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Notification not found"));
    }

    private DoctorNotificationDto toDto(DoctorNotification notification) {
        DoctorNotificationDto dto = new DoctorNotificationDto();
        dto.setId(notification.getId());
        dto.setDoctorId(notification.getDoctorId());
        dto.setDoctorName(notification.getDoctorName());
        dto.setUnitName(notification.getUnitName());
        dto.setWeekStartDate(notification.getWeekStartDate());
        dto.setTitle(notification.getTitle());
        dto.setMessage(notification.getMessage());
        dto.setType(notification.getType());
        dto.setRead(notification.getRead());
        dto.setCreatedAt(notification.getCreatedAt());
        return dto;
    }

    private String normalizeType(String type) {
        if (type == null || type.isBlank()) {
            return "info";
        }
        return type.trim().toLowerCase();
    }
}