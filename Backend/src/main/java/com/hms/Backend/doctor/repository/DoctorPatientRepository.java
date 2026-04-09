package com.hms.Backend.doctor.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.doctor.model.DoctorPatient;

public interface DoctorPatientRepository extends JpaRepository<DoctorPatient, Long> {
	java.util.Optional<DoctorPatient> findByPatientCodeIgnoreCase(String patientCode);
}