

package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabTestBilling;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LabTestBillingRepository extends JpaRepository<LabTestBilling, Long> {
    List<LabTestBilling> findByPatientCodeAndStatus(String patientCode, String status);
    List<LabTestBilling> findByStatus(String status);
    Optional<LabTestBilling> findByRequestId(Long requestId);
}
