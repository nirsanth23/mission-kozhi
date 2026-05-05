package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseVitals;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface NurseVitalsRepository extends JpaRepository<NurseVitals, Long> {
    List<NurseVitals> findByPatientIdOrderByRecordedAtDesc(String patientId);
    long countByStatus(String status);
    List<NurseVitals> findTop5ByStatusOrderByRecordedAtDesc(String status);
    
    @Query("SELECT COUNT(DISTINCT v.patientId) FROM NurseVitals v")
    long countDistinctPatientIds();
}
