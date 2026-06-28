package com.hms.Backend.admin.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminDoctorFeeConfig;

/**
 * This repository handles database operations (Save, Find, Delete) 
 * for doctor fee and schedule configurations.
 */
public interface AdminDoctorFeeConfigRepository extends JpaRepository<AdminDoctorFeeConfig, Long> {

    List<AdminDoctorFeeConfig> findAllByOrderBySpecializationAscDoctorNameAsc();

    Optional<AdminDoctorFeeConfig> findByDoctorNameIgnoreCase(
        String doctorName
    );

    Optional<AdminDoctorFeeConfig> findFirstByDoctorNameIgnoreCase(
        String doctorName
    );

    Optional<AdminDoctorFeeConfig> findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(
        String doctorName,
        String specialization
    );

    Optional<AdminDoctorFeeConfig> findFirstByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(
        String doctorName,
        String specialization
    );

    boolean existsByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(String doctorName, String specialization);
}
