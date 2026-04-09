package com.hms.Backend.admin.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminDoctorDutyFeeConfig;

public interface AdminDoctorDutyFeeConfigRepository extends JpaRepository<AdminDoctorDutyFeeConfig, Long> {

    List<AdminDoctorDutyFeeConfig> findAllByOrderBySpecializationAscDoctorNameAsc();

    Optional<AdminDoctorDutyFeeConfig> findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(
        String doctorName,
        String specialization
    );

    boolean existsByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(String doctorName, String specialization);
}
