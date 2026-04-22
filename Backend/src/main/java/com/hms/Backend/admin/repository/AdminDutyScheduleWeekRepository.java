package com.hms.Backend.admin.repository;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminDutyScheduleWeek;

public interface AdminDutyScheduleWeekRepository extends JpaRepository<AdminDutyScheduleWeek, Long> {
    Optional<AdminDutyScheduleWeek> findByStaffTypeIgnoreCaseAndWeekStartDate(String staffType, LocalDate weekStartDate);
    java.util.List<AdminDutyScheduleWeek> findByStaffTypeIgnoreCase(String staffType);
    boolean existsByStaffTypeIgnoreCaseAndWeekStartDate(String staffType, LocalDate weekStartDate);
    void deleteByStaffTypeIgnoreCase(String staffType);
}
