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

    public List<Billing> getAllTransactions() {
        return billingRepository.findAllByOrderByIdDesc();
    }

    @Transactional
    public Billing processPayment(Billing billing) {
        if (billing.getTransactionId() == null || billing.getTransactionId().isEmpty()) {
            // Generate a random transaction ID if not provided (e.g. #TXN-XXXXXX)
            int randomNum = (int) (Math.random() * 900000) + 100000;
            billing.setTransactionId("#TXN-" + randomNum);
        }
        return billingRepository.save(billing);
    }

    @Transactional
    public Billing updateBilling(Long id, Billing updated) {
        Billing existing = billingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Billing not found with id: " + id));
        existing.setPatientName(updated.getPatientName());
        existing.setPatientRef(updated.getPatientRef());
        existing.setAmount(updated.getAmount());
        existing.setMethod(updated.getMethod());
        existing.setStatus(updated.getStatus());
        return billingRepository.save(existing);
    }

    @Transactional
    public void deleteBilling(Long id) {
        if (!billingRepository.existsById(id)) {
            throw new RuntimeException("Billing not found with id: " + id);
        }
        billingRepository.deleteById(id);
    }

    public Map<String, Object> getBillingSummary() {
        Double totalCollectedVal = billingRepository.sumAmountByStatus("Completed");
        double totalCollected = totalCollectedVal != null ? totalCollectedVal : 0.0;

        Double pendingInvoiceAmountVal = billingRepository.sumAmountByStatus("Pending");
        double pendingInvoiceAmount = pendingInvoiceAmountVal != null ? pendingInvoiceAmountVal : 0.0;

        long totalInsurance = billingRepository.countInsuranceTransactions("insurance");
        double insuranceApproval = 0.0; // show 0% when no claims processed yet
        long completedInsurance = 0;
        long declinedInsurance = 0;
        double averagePayout = 0.0;

        if (totalInsurance > 0) {
            completedInsurance = billingRepository.countCompletedInsuranceTransactions("insurance");
            declinedInsurance = billingRepository.countDeclinedInsuranceTransactions("insurance");
            insuranceApproval = Math.round(((double) completedInsurance / totalInsurance) * 100.0 * 10.0) / 10.0;
            
            Double sumCompletedInsurance = billingRepository.sumCompletedInsuranceAmount("insurance");
            if (sumCompletedInsurance != null && completedInsurance > 0) {
                averagePayout = sumCompletedInsurance / completedInsurance;
            }
        }

        long totalTransactions = billingRepository.count();
        double reconciliationMatch = 100.0;
        if (totalTransactions > 0) {
            long resolvedCount = billingRepository.findAll().stream()
                .filter(b -> "Completed".equalsIgnoreCase(b.getStatus()) || "Declined".equalsIgnoreCase(b.getStatus()))
                .count();
            reconciliationMatch = Math.round(((double) resolvedCount / totalTransactions) * 100.0 * 10.0) / 10.0;
        }

        LocalDateTime startOfDay = LocalDateTime.now().with(LocalTime.MIN);
        LocalDateTime endOfDay = LocalDateTime.now().with(LocalTime.MAX);
        long todaysTransactions = billingRepository.countByCreatedAtBetween(startOfDay, endOfDay);

        Map<String, Object> summary = new HashMap<>();
        
        Double aetnaPendingVal = billingRepository.sumPendingInsuranceAmount("insurance");
        double aetnaAmount = aetnaPendingVal != null ? aetnaPendingVal : 0.0;
        double hospitalTrustAmount = pendingInvoiceAmount - aetnaAmount;

        summary.put("totalCollected", totalCollected);
        summary.put("pendingInvoiceAmount", pendingInvoiceAmount);
        summary.put("insuranceApproval", insuranceApproval);
        summary.put("todaysTransactions", todaysTransactions);
        summary.put("claimsSubmitted", totalInsurance);
        summary.put("rejectionQueries", declinedInsurance);
        summary.put("averagePayout", averagePayout);
        summary.put("reconciliationMatch", reconciliationMatch);
        summary.put("hospitalTrustAmount", hospitalTrustAmount);
        summary.put("aetnaAmount", aetnaAmount);

        // Dynamic month-over-month % change for Total Collected
        LocalDate today = LocalDate.now();
        LocalDateTime thisMonthStart = today.withDayOfMonth(1).atStartOfDay();
        LocalDateTime lastMonthStart = today.minusMonths(1).withDayOfMonth(1).atStartOfDay();
        LocalDateTime lastMonthEnd = thisMonthStart; // first day of current month = end of last month

        Double thisMonthCollected = billingRepository.sumCompletedAmountBetween(thisMonthStart, LocalDateTime.now());
        Double lastMonthCollected = billingRepository.sumCompletedAmountBetween(lastMonthStart, lastMonthEnd);

        double thisVal = thisMonthCollected != null ? thisMonthCollected : 0.0;
        double lastVal = lastMonthCollected != null ? lastMonthCollected : 0.0;

        String totalCollectedChange;
        if (lastVal == 0 && thisVal == 0) {
            totalCollectedChange = "0%";
        } else if (lastVal == 0) {
            totalCollectedChange = "+100%"; // new revenue from zero
        } else {
            double pctChange = Math.round(((thisVal - lastVal) / lastVal) * 100.0 * 10.0) / 10.0;
            totalCollectedChange = (pctChange >= 0 ? "+" : "") + pctChange + "%";
        }
        summary.put("totalCollectedChange", totalCollectedChange);
        summary.put("pendingInvoiceLabel", "Current Month");
        summary.put("insuranceApprovalLabel", totalInsurance > 0 ? "Calculated" : "Target");
        summary.put("todaysTransactionsLabel", "Real-time");

        // Dynamic disbursement schedule: Hospital Trust runs at 10:00, 14:00, 18:00
        LocalTime now = LocalTime.now();
        LocalTime[] slots = { LocalTime.of(10, 0), LocalTime.of(14, 0), LocalTime.of(18, 0) };
        String nextSlot = null;
        boolean isToday = false;
        for (LocalTime slot : slots) {
            if (now.isBefore(slot)) {
                nextSlot = String.format("%02d:%02d", slot.getHour(), slot.getMinute());
                isToday = true;
                break;
            }
        }
        if (nextSlot == null) {
            nextSlot = String.format("%02d:%02d", slots[0].getHour(), slots[0].getMinute());
        }
        summary.put("hospitalTrustScheduleTime", nextSlot);
        summary.put("hospitalTrustScheduleDay", isToday ? "today" : "tomorrow");

        // Dynamic Aetna batch status
        summary.put("aetnaStatusText", aetnaAmount > 0 ? "Processing batch..." : "No pending claims");

        return summary;
    }
}
