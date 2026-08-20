package com.hms.Backend.doctor.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.doctor.model.DoctorNotification;

public interface DoctorNotificationRepository extends JpaRepository<DoctorNotification, Long> {
    List<DoctorNotification> findByUnitNameAndWeekStartDate(String unitName, LocalDate weekStartDate);
    List<DoctorNotification> findByDoctorNameAndWeekStartDate(String doctorName, LocalDate weekStartDate);
    List<DoctorNotification> findByDoctorNameIgnoreCaseOrderByCreatedAtDesc(String doctorName);
    List<DoctorNotification> findByDoctorIdOrderByCreatedAtDesc(String doctorId);
}