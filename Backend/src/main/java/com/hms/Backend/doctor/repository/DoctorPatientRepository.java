package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DoctorPatient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DoctorPatientRepository extends JpaRepository<DoctorPatient, Long> {
}
