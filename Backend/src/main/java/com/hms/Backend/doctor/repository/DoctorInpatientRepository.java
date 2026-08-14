package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DoctorInpatient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DoctorInpatientRepository extends JpaRepository<DoctorInpatient, Long> {
    Optional<DoctorInpatient> findFirstByPatientIdAndStatusOrderByIdDesc(String patientId, String status);
    java.util.List<DoctorInpatient> findByDoctorId(String doctorId);
}
