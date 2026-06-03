package com.hms.Backend.doctor.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.hms.Backend.doctor.model.DoctorPatient;

@Repository
public interface DoctorPatientRepository extends JpaRepository<DoctorPatient, Long> {
    Optional<DoctorPatient> findByPatientCode(String patientCode);
}

