package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.DoctorConsultationFee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DoctorConsultationFeeRepository extends JpaRepository<DoctorConsultationFee, Long> {
    Optional<DoctorConsultationFee> findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(String doctorName, String specialization);
    Optional<DoctorConsultationFee> findByDoctorNameIgnoreCase(String doctorName);
    Optional<DoctorConsultationFee> findByDoctorId(String doctorId);
}
