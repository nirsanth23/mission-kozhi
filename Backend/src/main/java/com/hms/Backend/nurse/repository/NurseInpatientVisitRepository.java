package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseInpatientVisit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NurseInpatientVisitRepository extends JpaRepository<NurseInpatientVisit, Long> {
    List<NurseInpatientVisit> findByPatientIdOrderByVisitDateTimeDesc(String patientId);
    List<NurseInpatientVisit> findByNurseIdOrderByVisitDateTimeDesc(String nurseId);
    long countByPatientId(String patientId);
}