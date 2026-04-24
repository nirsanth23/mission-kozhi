package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.EmergencyCase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface EmergencyCaseRepository extends JpaRepository<EmergencyCase, Long> {
    Optional<EmergencyCase> findByCaseNumber(String caseNumber);

    @Query(value = "SELECT case_number FROM emergency_cases ORDER BY id DESC LIMIT 1", nativeQuery = true)
    String findLastCaseNumber();
}
