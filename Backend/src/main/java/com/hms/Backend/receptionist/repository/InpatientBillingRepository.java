package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.InpatientBilling;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InpatientBillingRepository extends JpaRepository<InpatientBilling, Long> {
    List<InpatientBilling> findAllByOrderByIdDesc();
    List<InpatientBilling> findByStatusNotOrderByIdDesc(String status);
    Optional<InpatientBilling> findByInvoiceId(String invoiceId);
    Optional<InpatientBilling> findByPatientId(String patientId);
    Optional<InpatientBilling> findFirstByPatientIdAndStatusOrderByIdDesc(String patientId, String status);
    Optional<InpatientBilling> findFirstByPatientIdOrderByIdDesc(String patientId);
}
