package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabTechnicianNotification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface LabTechnicianNotificationRepository extends JpaRepository<LabTechnicianNotification, Long> {
    List<LabTechnicianNotification> findByLabTechIdOrderByCreatedAtDesc(String labTechId);
    Optional<LabTechnicianNotification> findTopByLabTechIdAndUnitNameAndWeekStartDateOrderByCreatedAtDesc(String labTechId, String unitName, LocalDate weekStartDate);
    List<LabTechnicianNotification> findByUnitNameAndWeekStartDate(String unitName, LocalDate weekStartDate);
}
