package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.InpatientBilling;
import com.hms.Backend.receptionist.model.InsuranceClaim;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.InsuranceClaimRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class InsuranceClaimService {

    @Autowired
    private InsuranceClaimRepository insuranceClaimRepository;

    @Autowired
    @Lazy
    private InpatientBillingService inpatientBillingService;

    public List<InsuranceClaim> getAllClaims() {
        return insuranceClaimRepository.findAll();
    }

    public void createClaim(InpatientBilling billing, PatientRegistration patient) {
        if (patient.getInsuranceProvider() == null || patient.getInsuranceProvider().isBlank()) {
            return;
        }

        InsuranceClaim claim = new InsuranceClaim();
        claim.setClaimId("CLM" + System.currentTimeMillis() % 100000);
        claim.setInvoiceId(billing.getInvoiceId());
        claim.setPatientId(patient.getPatientId());
        claim.setPatientName(patient.getName());
        claim.setInsuranceCompany(patient.getInsuranceProvider());
        claim.setPolicyNumber(patient.getInsurancePolicyNumber());
        claim.setTotalBill(billing.getTotalAmount());
        claim.setClaimStatus("Pending");
        claim.setApprovedAmount(BigDecimal.ZERO);
        claim.setRemainingBalance(billing.getTotalAmount());

        insuranceClaimRepository.save(claim);
    }

    public InsuranceClaim updateClaim(String claimId, String status, BigDecimal approvedAmount) {
        Optional<InsuranceClaim> claimOpt = insuranceClaimRepository.findByClaimId(claimId);
        if (claimOpt.isEmpty()) {
            throw new RuntimeException("Claim not found");
        }

        InsuranceClaim claim = claimOpt.get();
        claim.setClaimStatus(status);
        claim.setApprovedAmount(approvedAmount != null ? approvedAmount : BigDecimal.ZERO);
        
        BigDecimal remaining = claim.getTotalBill().subtract(claim.getApprovedAmount());
        if (remaining.compareTo(BigDecimal.ZERO) < 0) {
            remaining = BigDecimal.ZERO;
        }
        claim.setRemainingBalance(remaining);

        InsuranceClaim savedClaim = insuranceClaimRepository.save(claim);

        // Sync with Billing
        inpatientBillingService.syncInsuranceUpdate(savedClaim.getInvoiceId(), savedClaim.getApprovedAmount(), savedClaim.getRemainingBalance(), savedClaim.getClaimStatus());

        return savedClaim;
    }
}
