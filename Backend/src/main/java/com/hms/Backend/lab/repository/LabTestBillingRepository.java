package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabTestBilling;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface LabTestBillingRepository extends JpaRepository<LabTestBilling, Long> {
    List<LabTestBilling> findByPatientCodeAndStatus(String patientCode, String status);
    List<LabTestBilling> findByStatus(String status);
}
