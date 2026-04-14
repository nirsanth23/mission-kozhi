package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseVitals;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface NurseVitalsRepository extends JpaRepository<NurseVitals, Long> {
    Optional<NurseVitals> findFirstByPatientIdOrderByRecordedAtDesc(String patientId);
}
