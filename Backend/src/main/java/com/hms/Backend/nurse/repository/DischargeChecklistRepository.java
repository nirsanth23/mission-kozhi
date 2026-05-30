package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.DischargeChecklist;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface DischargeChecklistRepository extends JpaRepository<DischargeChecklist, Long> {
    Optional<DischargeChecklist> findByPatientId(String patientId);
}
