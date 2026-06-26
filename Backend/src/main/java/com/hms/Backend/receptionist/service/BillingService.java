package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.Billing;
import com.hms.Backend.receptionist.repository.BillingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class BillingService {

    @Autowired
    private BillingRepository billingRepository;

    public Map<String, Object> getBillingSummary() {
        Billing summaryRecord = billingRepository.findById(1L).orElse(new Billing(0.0, 0.0, 0.0, 0));
        
        Map<String, Object> summary = new HashMap<>();
        summary.put("totalCollected", summaryRecord.getTotalCollected());
        summary.put("pendingInvoiceAmount", summaryRecord.getPendingInvoiceAmount());
        summary.put("insuranceApproval", summaryRecord.getInsuranceApproval());
        summary.put("todaysTransactions", summaryRecord.getTodaysTransactions());

        // Fill remaining values with dummy data since they are not in the new table schema yet.
        summary.put("claimsSubmitted", 0);
        summary.put("rejectionQueries", 0);
        summary.put("averagePayout", 0.0);
        summary.put("reconciliationMatch", 100.0);
        summary.put("hospitalTrustAmount", 0.0);
        summary.put("aetnaAmount", 0.0);
        summary.put("totalCollectedChange", "0%");
        summary.put("pendingInvoiceLabel", "Current Month");
        summary.put("insuranceApprovalLabel", "Target");
        summary.put("todaysTransactionsLabel", "Real-time");
        summary.put("hospitalTrustScheduleTime", "10:00");
        summary.put("hospitalTrustScheduleDay", "today");
        summary.put("aetnaStatusText", "No pending claims");

        return summary;
    }

    @Transactional
    public Billing updateSummary(Billing updated) {
        Billing existing = billingRepository.findById(1L).orElse(new Billing());
        existing.setId(1L);
        existing.setTotalCollected(updated.getTotalCollected());
        existing.setPendingInvoiceAmount(updated.getPendingInvoiceAmount());
        existing.setInsuranceApproval(updated.getInsuranceApproval());
        existing.setTodaysTransactions(updated.getTodaysTransactions());
        return billingRepository.save(existing);
    }
}
