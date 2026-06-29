package com.hms.Backend.receptionist.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.model.InpatientBilling;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.InpatientBillingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;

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
    @Lazy
    private InsuranceClaimService insuranceClaimService;

    private final ObjectMapper mapper = new ObjectMapper();

    public List<InpatientBilling> getAllTransactions() {
        return repository.findAllByOrderByIdDesc();
    }

    public InpatientBilling getBillingByInvoiceId(String invoiceId) {
        return repository.findByInvoiceId(invoiceId).orElseThrow(() -> new RuntimeException("Invoice not found: " + invoiceId));
    }

    public InpatientBilling createBillingRecord(Inpatient inpatient) {
        InpatientBilling billing = new InpatientBilling();
        billing.setInvoiceId("INP" + (System.currentTimeMillis() % 100000));
        billing.setPatientId(inpatient.getPatientId());
        billing.setPatientName(inpatient.getPatientName());
        billing.setAdmitDate(inpatient.getAdmissionDate());
        billing.setDischargeDate(inpatient.getDischargeDate());
        
        Optional<PatientRegistration> patientOpt = patientRegistrationService.getPatientById(inpatient.getPatientId());
        PatientRegistration patient = null;

        if (patientOpt.isPresent()) {
            patient = patientOpt.get();
        }

        billing.setStatus("Pending");

        long daysStayed = calculateDays(inpatient.getAdmissionDate(), inpatient.getDischargeDate());
        if (daysStayed == 0) daysStayed = 1;

        BigDecimal chargePerDay = new BigDecimal("1500.00");
        BigDecimal roomTotal = chargePerDay.multiply(BigDecimal.valueOf(daysStayed));
        billing.setRoomChargesJson(createRoomChargeJson(inpatient.getWard(), chargePerDay, daysStayed, roomTotal));

        BigDecimal docDailyCharge = new BigDecimal("500.00");
        BigDecimal docTotal = docDailyCharge.multiply(BigDecimal.valueOf(daysStayed));
        billing.setDoctorChargesJson(createDoctorChargeJson("Daily Nursing Round", daysStayed, docDailyCharge, docTotal));

        BigDecimal nursingDailyCharge = new BigDecimal("300.00");
        BigDecimal nursingTotal = nursingDailyCharge.multiply(BigDecimal.valueOf(daysStayed));
        billing.setNursingChargesJson(createNursingChargeJson("Daily Nursing Round", daysStayed, nursingDailyCharge, nursingTotal));

        BigDecimal total = roomTotal.add(docTotal).add(nursingTotal);
        billing.setTotalAmount(total);
        billing.setRemainingBalance(total);
        
        InpatientBilling saved = repository.save(billing);

        return saved;
    }

    public InpatientBilling processPayment(String invoiceId, String paymentMethod) {
        InpatientBilling billing = getBillingByInvoiceId(invoiceId);
        
        if (billing.getStatus().equals("Insurance Pending")) {
            throw new RuntimeException("Cannot process payment while insurance claim is pending.");
        }
        
        billing.setPaymentMethod(paymentMethod);
        billing.setStatus("Paid");
        billing.setRemainingBalance(BigDecimal.ZERO);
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

    private long calculateDays(String start, String end) {
        try {
            LocalDate d1 = LocalDate.parse(start.split(" ")[0]);
            LocalDate d2 = LocalDate.parse(end.split(" ")[0]);
            return ChronoUnit.DAYS.between(d1, d2);
        } catch (Exception e) {
            return 1;
        }
    }

    private String createRoomChargeJson(String wardName, BigDecimal chargePerDay, long days, BigDecimal total) {
        ArrayNode arr = mapper.createArrayNode();
        ObjectNode node = mapper.createObjectNode();
        node.put("wardName", wardName != null ? wardName : "General Ward");
        node.put("chargePerDay", chargePerDay);
        node.put("daysStayed", days);
        node.put("total", total);
        arr.add(node);
        return arr.toString();
    }

    private String createDoctorChargeJson(String name, long qty, BigDecimal unitPrice, BigDecimal total) {
        ArrayNode arr = mapper.createArrayNode();
        ObjectNode node = mapper.createObjectNode();
        node.put("chargeName", name);
        node.put("quantity", qty);
        node.put("unitPrice", unitPrice);
        node.put("total", total);
        arr.add(node);
        return arr.toString();
    }

    private String createNursingChargeJson(String name, long qty, BigDecimal unitPrice, BigDecimal total) {
        ArrayNode arr = mapper.createArrayNode();
        ObjectNode node = mapper.createObjectNode();
        node.put("serviceName", name);
        node.put("quantity", qty);
        node.put("unitPrice", unitPrice);
        node.put("total", total);
        arr.add(node);
        return arr.toString();
    }
}
