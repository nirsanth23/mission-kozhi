package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseExtraService;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NurseExtraServiceRepository extends JpaRepository<NurseExtraService, Long> {
    List<NurseExtraService> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<NurseExtraService> findByNurseIdOrderByCreatedAtDesc(String nurseId);
    List<NurseExtraService> findByPatientIdAndStatus(String patientId, String status);
}