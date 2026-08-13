package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DischargedPatient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DischargedPatientRepository extends JpaRepository<DischargedPatient, Long> {
    List<DischargedPatient> findByPatientId(String patientId);
    List<DischargedPatient> findByDoctorId(String doctorId);
}
