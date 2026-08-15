package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.InpatientBilling;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InpatientBillingRepository extends JpaRepository<InpatientBilling, Long> {
    List<InpatientBilling> findAllByOrderByIdDesc();
    java.util.Optional<InpatientBilling> findByInvoiceId(String invoiceId);
    java.util.Optional<InpatientBilling> findByPatientId(String patientId);
}
