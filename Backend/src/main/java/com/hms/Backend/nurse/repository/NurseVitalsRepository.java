package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseVitals;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NurseVitalsRepository extends JpaRepository<NurseVitals, Long> {
    Optional<NurseVitals> findFirstByPatientIdOrderByRecordedAtDesc(String patientId);

    List<NurseVitals> findByPatientIdOrderByRecordedAtDesc(String patientId);

    @Query("SELECT COUNT(DISTINCT v.patientId) FROM NurseVitals v")
    long countDistinctPatientIds();

    long countByStatus(String status);
}
