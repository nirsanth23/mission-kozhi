package com.hms.Backend.receptionist.repository;

import com.hms.Backend.nurse.model.NurseExtraService;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LabServicesRepository extends JpaRepository<NurseExtraService, Long> {
    List<NurseExtraService> findByPatientTypeOrderByCreatedAtDesc(String patientType);
}
