package com.hms.Backend.receptionist.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.hms.Backend.admin.model.AdminServiceOtherPricing;
import com.hms.Backend.admin.repository.AdminServiceOtherPricingRepository;
import com.hms.Backend.doctor.repository.DoctorInpatientRepository;
import com.hms.Backend.doctor.repository.InpatientHistoryRepository;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.model.InpatientBilling;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.InpatientBillingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@Service
public class InpatientBillingService {

    @Autowired
    private InpatientBillingRepository repository;

    @Autowired
    private PatientRegistrationService patientRegistrationService;

    @Autowired
    private DoctorInpatientRepository doctorInpatientRepository;

    @Autowired
    private InpatientHistoryRepository inpatientHistoryRepository;

    @Autowired
    private AdminServiceOtherPricingRepository otherPricingRepository;

    @Autowired
    @Lazy
    private InsuranceClaimService insuranceClaimService;

    private final ObjectMapper mapper = new ObjectMapper();

    @Transactional
    public List<InpatientBilling> getAllTransactions() {
        syncInpatientBillings();
        return repository.findAllByOrderByIdDesc();
    }

    @Transactional
    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    public void syncInpatientBillings() {
        try {
            // Assign clean sequential invoice IDs: INW1, INW2, INW3... starting from 1 in order
            List<InpatientBilling> all = repository.findAll();
            all.sort((a, b) -> Long.compare(a.getId(), b.getId()));
            int seq = 1;
            for (InpatientBilling b : all) {
                String targetId = "INW" + seq++;
                if (!targetId.equals(b.getInvoiceId())) {
                    b.setInvoiceId(targetId);
                    repository.save(b);
                }
            }
        } catch (Exception e) {
            System.err.println("Error syncing inpatient billings: " + e.getMessage());
        }
    }

    public InpatientBilling getBillingByInvoiceId(String invoiceId) {
        return repository.findByInvoiceId(invoiceId).orElseThrow(() -> new RuntimeException("Invoice not found: " + invoiceId));
    }

    public InpatientBilling createBillingRecord(Inpatient inpatient) {
        if (inpatient.getWard() != null && inpatient.getWard().toLowerCase().contains("dressing")) {
            return null;
        }

        InpatientBilling billing = new InpatientBilling();
        billing.setInvoiceId("INW" + System.currentTimeMillis());
        billing.setPatientId(inpatient.getPatientId());
        billing.setPatientName(inpatient.getPatientName());
        billing.setAdmitDate(inpatient.getAdmissionDate());
        billing.setDischargeDate(inpatient.getDischargeDate());
        billing.setStatus("Pending");
        billing.setPaymentMethod("-");

        String roomName = getRoomName(inpatient.getWard());
        BigDecimal roomPrice = getRoomPrice(inpatient.getWard());
        long days = calculateDays(inpatient.getAdmissionDate(), inpatient.getDischargeDate());
        BigDecimal roomTotal = roomPrice.multiply(BigDecimal.valueOf(days));

        billing.setRoomChargesJson(createRoomChargeJson(roomName, roomPrice, days, roomTotal));
        billing.setDoctorChargesJson(null);
        billing.setTotalAmount(roomTotal);
        billing.setRemainingBalance(roomTotal);
        
        InpatientBilling saved = repository.save(billing);

        syncInpatientBillings();
        return getBillingByInvoiceId(saved.getInvoiceId());
    }

    public InpatientBilling processPayment(String invoiceId, String paymentMethod) {
        InpatientBilling billing = getBillingByInvoiceId(invoiceId);
        
        if (billing.getStatus().equals("Insurance Pending")) {
            throw new RuntimeException("Cannot process payment while insurance claim is pending.");
        }
        
        billing.setPaymentMethod(paymentMethod != null ? paymentMethod : "Cash");
        billing.setStatus("Paid");
        billing.setRemainingBalance(BigDecimal.ZERO);
        return repository.save(billing);
    }

    public InpatientBilling updatePaymentStatus(String invoiceId, String paymentMethod, String status) {
        InpatientBilling billing = getBillingByInvoiceId(invoiceId);
        if (paymentMethod != null && !paymentMethod.isBlank()) {
            billing.setPaymentMethod(paymentMethod);
        }
        if (status != null && !status.isBlank()) {
            billing.setStatus(status);
            if ("Paid".equalsIgnoreCase(status)) {
                billing.setRemainingBalance(BigDecimal.ZERO);
            }
        }
        return repository.save(billing);
    }

    public InpatientBilling useInsuranceForBilling(String invoiceId) {
        InpatientBilling billing = getBillingByInvoiceId(invoiceId);
        
        if (!billing.getStatus().equals("Pending")) {
            throw new RuntimeException("Invoice is not in a valid state to use insurance.");
        }

        Optional<PatientRegistration> patientOpt = patientRegistrationService.getPatientById(billing.getPatientId());
        if (patientOpt.isEmpty()) {
            throw new RuntimeException("Patient not found for this invoice.");
        }

        PatientRegistration patient = patientOpt.get();
        if (patient.getInsuranceProvider() == null || patient.getInsuranceProvider().isBlank()) {
            throw new RuntimeException("Patient does not have insurance details saved.");
        }

        billing.setStatus("Insurance Pending");
        InpatientBilling saved = repository.save(billing);

        insuranceClaimService.createClaim(saved, patient);

        return saved;
    }

    public void syncInsuranceUpdate(String invoiceId, BigDecimal approvedAmount, BigDecimal remainingBalance, String status) {
        Optional<InpatientBilling> billingOpt = repository.findByInvoiceId(invoiceId);
        if (billingOpt.isPresent()) {
            InpatientBilling billing = billingOpt.get();
            billing.setInsuranceApprovedAmount(approvedAmount);
            billing.setRemainingBalance(remainingBalance);
            
            if ("Rejected".equals(status)) {
                billing.setRemainingBalance(billing.getTotalAmount());
                billing.setStatus("Awaiting Patient Payment");
            } else if ("Approved".equals(status) || "Partially Approved".equals(status)) {
                billing.setStatus("Awaiting Patient Payment");
                if (remainingBalance.compareTo(BigDecimal.ZERO) == 0) {
                     billing.setStatus("Paid");
                     billing.setPaymentMethod("Insurance");
                }
            } else {
                billing.setStatus("Insurance Pending");
            }
            
            repository.save(billing);
        }
    }

    public BigDecimal getRoomPrice(String ward) {
        String itemName = (ward != null && ward.toUpperCase().contains("ICU")) ? "ICU Room" : "General Ward Room";
        try {
            List<AdminServiceOtherPricing> items = otherPricingRepository.findByItemNameIgnoreCase(itemName);
            if (items != null && !items.isEmpty() && items.get(0).getCharge() != null) {
                return items.get(0).getCharge();
            }
        } catch (Exception e) {
            // fallback
        }
        return (ward != null && ward.toUpperCase().contains("ICU")) ? new BigDecimal("10000.00") : new BigDecimal("5000.00");
    }

    public String getRoomName(String ward) {
        return (ward != null && ward.toUpperCase().contains("ICU")) ? "ICU Room" : "General Ward Room";
    }

    public long calculateDays(String start, String end) {
        if (start == null) return 1;
        try {
            LocalDate d1 = LocalDate.parse(start.split(" ")[0]);
            LocalDate d2 = (end != null && !end.isBlank()) ? LocalDate.parse(end.split(" ")[0]) : LocalDate.now();
            long days = ChronoUnit.DAYS.between(d1, d2);
            return days < 1 ? 1 : days;
        } catch (Exception e) {
            return 1;
        }
    }

    public String createRoomChargeJson(String roomName, BigDecimal chargePerDay, long days, BigDecimal total) {
        ArrayNode arr = mapper.createArrayNode();
        ObjectNode node = mapper.createObjectNode();
        node.put("roomName", roomName != null ? roomName : "General Ward Room");
        node.put("chargePerDay", chargePerDay);
        node.put("daysStayed", days);
        node.put("total", total);
        arr.add(node);
        return arr.toString();
    }
}
