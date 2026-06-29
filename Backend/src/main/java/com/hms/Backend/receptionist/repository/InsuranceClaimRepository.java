package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.InsuranceClaim;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface InsuranceClaimRepository extends JpaRepository<InsuranceClaim, Long> {
    Optional<InsuranceClaim> findByClaimId(String claimId);
    Optional<InsuranceClaim> findByInvoiceId(String invoiceId);
}
