package com.hms.Backend.receptionist.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.hms.Backend.receptionist.model.PatientRegistration;
import java.util.Optional;

@Repository
public interface PatientRegistrationRepository extends JpaRepository<PatientRegistration, String> {
    Optional<PatientRegistration> findTopByPatientIdIsNotNullOrderByPatientIdDesc();
    Optional<PatientRegistration> findByPatientId(String patientId);
    java.util.List<PatientRegistration> findByPatientIdIn(java.util.Collection<String> patientIds);

    @Query(value = "SELECT * FROM patient_registration WHERE patient_id ~ '^HMS[0-9]+$' ORDER BY CAST(SUBSTRING(patient_id, 4) AS INTEGER) DESC LIMIT 1", nativeQuery = true)
    Optional<PatientRegistration> findLastPatientByNumericId();

    // Used by Method 3 (link-account) to match an existing patient record
    Optional<PatientRegistration> findByMobileNumberAndNameIgnoreCase(String mobileNumber, String name);
}

