package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.GeneralFee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GeneralFeeRepository extends JpaRepository<GeneralFee, Long> {
    Optional<GeneralFee> findByInvoiceId(String invoiceId);
    List<GeneralFee> findByPatientId(String patientId);
    List<GeneralFee> findByPatientIdAndDate(String patientId, String date);
}
