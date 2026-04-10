package com.hms.Backend.receptionist.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.hms.Backend.receptionist.model.PatientRegistration;
import java.util.Optional;

@Repository
public interface PatientRegistrationRepository extends JpaRepository<PatientRegistration, String> {
    Optional<PatientRegistration> findTopByPatientIdIsNotNullOrderByPatientIdDesc();
    Optional<PatientRegistration> findByPatientId(String patientId);
}

