package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.hms.Backend.admin.model.AdminDutyScheduleUnit;

/**
 * This repository handles database operations for Units/Sections (e.g., 'General Ward').
 */
public interface AdminDutyScheduleUnitRepository extends JpaRepository<AdminDutyScheduleUnit, Long> {
}
