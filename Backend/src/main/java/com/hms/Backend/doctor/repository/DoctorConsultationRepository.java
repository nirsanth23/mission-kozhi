package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DoctorConsultation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DoctorConsultationRepository extends JpaRepository<DoctorConsultation, Long> {

    Optional<DoctorConsultation> findByVisitId(Long visitId);
}
