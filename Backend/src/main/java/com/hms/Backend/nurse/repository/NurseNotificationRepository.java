package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseNotification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface NurseNotificationRepository extends JpaRepository<NurseNotification, Long> {
    List<NurseNotification> findByNurseIdOrderByCreatedAtDesc(String nurseId);
    List<NurseNotification> findByUnitNameAndWeekStartDate(String unitName, java.time.LocalDate weekStartDate);
}
