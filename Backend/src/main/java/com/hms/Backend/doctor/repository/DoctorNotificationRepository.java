package com.hms.Backend.doctor.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.doctor.model.DoctorNotification;

public interface DoctorNotificationRepository extends JpaRepository<DoctorNotification, Long> {
}