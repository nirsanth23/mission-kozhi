package com.hms.Backend.admin.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminDutySchedule;

public interface AdminDutyScheduleRepository extends JpaRepository<AdminDutySchedule, Long> {
    Optional<AdminDutySchedule> findByStaffTypeIgnoreCase(String staffType);

    void deleteByStaffTypeIgnoreCase(String staffType);

    boolean existsByStaffTypeIgnoreCase(String staffType);
}
