package com.hms.Backend.admin.repository;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminDutyScheduleWeek;

/**
 * This repository handles database operations for the ROOT of a weekly schedule.
 */
public interface AdminDutyScheduleWeekRepository extends JpaRepository<AdminDutyScheduleWeek, Long> {
    Optional<AdminDutyScheduleWeek> findFirstByStaffTypeIgnoreCaseAndWeekStartDateAndMainCategoryAndOpdTypeOrderByIdDesc(String staffType, LocalDate weekStartDate, String mainCategory, String opdType);
    Optional<AdminDutyScheduleWeek> findByStaffTypeIgnoreCaseAndWeekStartDateAndMainCategoryAndOpdType(String staffType, LocalDate weekStartDate, String mainCategory, String opdType);
    java.util.List<AdminDutyScheduleWeek> findByStaffTypeIgnoreCaseAndWeekStartDate(String staffType, LocalDate weekStartDate);
    java.util.List<AdminDutyScheduleWeek> findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(String staffType, String mainCategory, String opdType);
    boolean existsByStaffTypeIgnoreCaseAndWeekStartDateAndMainCategoryAndOpdType(String staffType, LocalDate weekStartDate, String mainCategory, String opdType);
    void deleteByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(String staffType, String mainCategory, String opdType);
}
