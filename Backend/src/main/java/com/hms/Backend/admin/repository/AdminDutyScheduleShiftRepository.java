package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.hms.Backend.admin.model.AdminDutyScheduleShift;

/**
 * This repository handles database operations for Shift time slots (e.g., 09:00 AM - 05:00 PM).
 */
public interface AdminDutyScheduleShiftRepository extends JpaRepository<AdminDutyScheduleShift, Long> {
}
