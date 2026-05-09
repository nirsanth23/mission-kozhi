package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.AdminDoctorSlotOverride;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * This repository handles database operations for temporary schedule changes 
 * (like when a doctor is on leave for a specific day).
 */
@Repository
public interface AdminDoctorSlotOverrideRepository extends JpaRepository<AdminDoctorSlotOverride, Long> {

    List<AdminDoctorSlotOverride> findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndOverrideDateBetween(
            String doctorName, String specialization, LocalDate startDate, LocalDate endDate);

    List<AdminDoctorSlotOverride> findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndOverrideDate(
            String doctorName, String specialization, LocalDate date);

    Optional<AdminDoctorSlotOverride> findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndOverrideDateAndStartTimeAndEndTime(
            String doctorName, String specialization, LocalDate date, String startTime, String endTime);
}
