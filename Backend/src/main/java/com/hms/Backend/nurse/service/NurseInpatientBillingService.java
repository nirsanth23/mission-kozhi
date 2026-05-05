package com.hms.Backend.nurse.service;

import com.hms.Backend.nurse.model.NurseExtraService;
import com.hms.Backend.nurse.model.NurseInpatientVisit;
import com.hms.Backend.nurse.repository.NurseExtraServiceRepository;
import com.hms.Backend.nurse.repository.NurseInpatientVisitRepository;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.*;

@Service
public class NurseInpatientBillingService {

    @Autowired
    private NurseInpatientVisitRepository visitRepository;

    @Autowired
    private NurseExtraServiceRepository serviceRepository;

    @Autowired
    private InpatientRepository inpatientRepository;

    /**
     * Get the total nursing visit fee for a patient
     */
    public BigDecimal getNursingVisitFee(String patientId) {
        if (patientId == null) return BigDecimal.ZERO;
        List<NurseInpatientVisit> visits = visitRepository.findByPatientIdOrderByVisitDateTimeDesc(patientId);
        return visits.stream()
                .map(v -> v.getFee() != null ? v.getFee() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * Get the total extra services fee for a patient
     */
    public BigDecimal getExtraServicesFee(String patientId) {
        if (patientId == null) return BigDecimal.ZERO;
        List<NurseExtraService> services = serviceRepository.findByPatientIdAndStatus(patientId, "Completed");
        return services.stream()
                .map(s -> s.getTotalPrice() != null ? s.getTotalPrice() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * Get total nursing charges (visits + services)
     */
    public BigDecimal getTotalNursingCharges(String patientId) {
        return getNursingVisitFee(patientId).add(getExtraServicesFee(patientId));
    }

    /**
     * Get full billing breakdown for a patient
     */
    public Map<String, Object> getBillingBreakdown(String patientId) {
        List<NurseInpatientVisit> visits = visitRepository.findByPatientIdOrderByVisitDateTimeDesc(patientId);
        List<NurseExtraService> services = serviceRepository.findByPatientIdAndStatus(patientId, "Completed");

        BigDecimal visitFee = visits.stream()
                .map(v -> v.getFee() != null ? v.getFee() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal serviceFee = services.stream()
                .map(s -> s.getTotalPrice() != null ? s.getTotalPrice() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> breakdown = new LinkedHashMap<>();
        breakdown.put("patientId", patientId);
        breakdown.put("visitCount", visits.size());
        breakdown.put("visitFeeTotal", visitFee);
        breakdown.put("visits", visits);
        breakdown.put("serviceCount", services.size());
        breakdown.put("serviceFeeTotal", serviceFee);
        breakdown.put("services", services);
        breakdown.put("grandTotal", visitFee.add(serviceFee));

        return breakdown;
    }

    /**
     * Recalculate and update the Inpatient's totalAmount
     */
    public void recalculateInpatientBilling(String patientId) {
        if (patientId == null) return;
        BigDecimal nursingTotal = getTotalNursingCharges(patientId);

        // Find the most recent ADMITTED record for this patient and update totalAmount
        inpatientRepository.findFirstByPatientIdAndStatusOrderByCreatedAtDesc(patientId, "ADMITTED")
                .ifPresent(ip -> {
                    ip.setTotalAmount(nursingTotal);
                    inpatientRepository.save(ip);
                });
    }
}
