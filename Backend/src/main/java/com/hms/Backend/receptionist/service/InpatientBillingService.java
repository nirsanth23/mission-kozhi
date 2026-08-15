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
    private com.hms.Backend.nurse.repository.NurseExtraServiceRepository nurseExtraServiceRepository;

    @Autowired
    @Lazy
    private InsuranceClaimService insuranceClaimService;

    private final ObjectMapper mapper = new ObjectMapper();

    @Transactional
    public List<InpatientBilling> getAllTransactions() {
        syncInpatientBillings();
        return repository.findByStatusNotOrderByIdDesc("Admitted");
    }

    @Transactional
    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    public void syncInpatientBillings() {
        try {
            // 1. Sync any existing active inpatients from DoctorInpatient repository
            List<com.hms.Backend.doctor.model.DoctorInpatient> activeInpatients = doctorInpatientRepository.findActive();
            for (com.hms.Backend.doctor.model.DoctorInpatient ip : activeInpatients) {
                if (ip.getPatientId() != null) {
                    Optional<InpatientBilling> bOpt = repository.findFirstByPatientIdOrderByIdDesc(ip.getPatientId());
                    if (bOpt.isEmpty()) {
                        createBillingOnAdmit(ip.getPatientId(), ip.getPatientName(), ip.getDoctorName(), ip.getWard(), ip.getAdmissionDate());
                    } else {
                        InpatientBilling b = bOpt.get();
                        if (b.getDoctorIncharge() == null || b.getDoctorIncharge().isEmpty()) {
                            b.setDoctorIncharge(ip.getDoctorName());
                            repository.save(b);
                        }
                    }
                }
            }

            // 2. Assign clean sequential invoice IDs: INV1, INV2, INV3... starting from 1 in order for discharged/billable records
            List<InpatientBilling> billable = repository.findByStatusNotOrderByIdDesc("Admitted");
            billable.sort((a, b) -> Long.compare(a.getId(), b.getId()));
            int seq = 1;
            for (InpatientBilling b : billable) {
                String targetId = "INV" + seq++;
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

    @Transactional
    public InpatientBilling createBillingOnAdmit(String patientId, String patientName, String doctorIncharge, String ward, String admitDate) {
        if (ward != null && ward.toLowerCase().contains("dressing")) {
            return null;
        }

        Optional<InpatientBilling> existingOpt = repository.findFirstByPatientIdAndStatusOrderByIdDesc(patientId, "Admitted");
        InpatientBilling billing = existingOpt.orElseGet(InpatientBilling::new);

        if (billing.getInvoiceId() == null || billing.getInvoiceId().isEmpty()) {
            billing.setInvoiceId("TEMP_" + System.currentTimeMillis());
        }
        billing.setPatientId(patientId);
        if (patientName != null) billing.setPatientName(patientName);
        if (doctorIncharge != null) billing.setDoctorIncharge(doctorIncharge);
        billing.setAdmitDate(admitDate != null ? admitDate : LocalDate.now().toString());
        billing.setDischargeDate(null);
        billing.setStatus("Admitted");
        billing.setPaymentMethod("-");

        String roomName = getRoomName(ward);
        BigDecimal roomPrice = getRoomPrice(ward);
        long days = calculateDays(billing.getAdmitDate(), null);
        BigDecimal roomTotal = roomPrice.multiply(BigDecimal.valueOf(days));

        billing.setRoomChargesJson(createRoomChargeJson(roomName, roomPrice, days, roomTotal));

        List<com.hms.Backend.nurse.model.NurseExtraService> extraServices = nurseExtraServiceRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
        BigDecimal nursingTotal = BigDecimal.ZERO;
        if (extraServices != null && !extraServices.isEmpty()) {
            billing.setNursingChargesJson(createNursingChargesJson(extraServices));
            for (com.hms.Backend.nurse.model.NurseExtraService s : extraServices) {
                if (s.getTotalPrice() != null) {
                    nursingTotal = nursingTotal.add(s.getTotalPrice());
                }
            }
        } else {
            billing.setNursingChargesJson("[]");
        }

        BigDecimal grandTotal = roomTotal.add(nursingTotal);
        billing.setTotalAmount(grandTotal);

        return repository.save(billing);
    }

    @Transactional
    public InpatientBilling syncNurseServicesToBilling(String patientId) {
        if (patientId == null) return null;
        
        Optional<InpatientBilling> billingOpt = repository.findFirstByPatientIdAndStatusOrderByIdDesc(patientId, "Admitted");
        if (billingOpt.isEmpty()) {
            billingOpt = repository.findFirstByPatientIdOrderByIdDesc(patientId);
        }
        if (billingOpt.isEmpty()) return null;

        InpatientBilling billing = billingOpt.get();
        List<com.hms.Backend.nurse.model.NurseExtraService> extraServices = nurseExtraServiceRepository.findByPatientIdOrderByCreatedAtDesc(patientId);

        BigDecimal nursingTotal = BigDecimal.ZERO;
        if (extraServices != null && !extraServices.isEmpty()) {
            billing.setNursingChargesJson(createNursingChargesJson(extraServices));
            for (com.hms.Backend.nurse.model.NurseExtraService s : extraServices) {
                if (s.getTotalPrice() != null) {
                    nursingTotal = nursingTotal.add(s.getTotalPrice());
                }
            }
        } else {
            billing.setNursingChargesJson("[]");
        }

        BigDecimal roomTotal = BigDecimal.ZERO;
        try {
            if (billing.getRoomChargesJson() != null && !billing.getRoomChargesJson().isEmpty()) {
                ArrayNode arr = (ArrayNode) mapper.readTree(billing.getRoomChargesJson());
                if (arr.size() > 0) {
                    roomTotal = new BigDecimal(arr.get(0).path("total").asText("0"));
                }
            }
        } catch (Exception e) {}

        BigDecimal grandTotal = roomTotal.add(nursingTotal);
        billing.setTotalAmount(grandTotal);

        return repository.save(billing);
    }

    @Transactional
    public InpatientBilling finalizeBillingOnDischarge(String patientId, String patientName, String doctorIncharge, String ward, String admitDate, String dischargeDate) {
        if (ward != null && ward.toLowerCase().contains("dressing")) {
            return null;
        }

        Optional<InpatientBilling> billingOpt = repository.findFirstByPatientIdAndStatusOrderByIdDesc(patientId, "Admitted");
        InpatientBilling billing = billingOpt.orElseGet(InpatientBilling::new);

        if (billing.getInvoiceId() == null || billing.getInvoiceId().isEmpty() || billing.getInvoiceId().startsWith("TEMP_")) {
            billing.setInvoiceId("INV" + System.currentTimeMillis());
        }
        billing.setPatientId(patientId);
        if (patientName != null) billing.setPatientName(patientName);
        if (doctorIncharge != null) billing.setDoctorIncharge(doctorIncharge);
        if (admitDate != null) billing.setAdmitDate(admitDate);
        billing.setDischargeDate(dischargeDate != null ? dischargeDate : LocalDate.now().toString());
        billing.setStatus("Pending");
        billing.setPaymentMethod("-");

        String roomName = getRoomName(ward);
        BigDecimal roomPrice = getRoomPrice(ward);
        long days = calculateDays(billing.getAdmitDate(), billing.getDischargeDate());
        BigDecimal roomTotal = roomPrice.multiply(BigDecimal.valueOf(days));

        billing.setRoomChargesJson(createRoomChargeJson(roomName, roomPrice, days, roomTotal));

        List<com.hms.Backend.nurse.model.NurseExtraService> extraServices = nurseExtraServiceRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
        BigDecimal nursingTotal = BigDecimal.ZERO;
        if (extraServices != null && !extraServices.isEmpty()) {
            billing.setNursingChargesJson(createNursingChargesJson(extraServices));
            for (com.hms.Backend.nurse.model.NurseExtraService s : extraServices) {
                if (s.getTotalPrice() != null) {
                    nursingTotal = nursingTotal.add(s.getTotalPrice());
                }
            }
        } else {
            billing.setNursingChargesJson("[]");
        }

        BigDecimal grandTotal = roomTotal.add(nursingTotal);
        billing.setTotalAmount(grandTotal);

        InpatientBilling saved = repository.save(billing);
        syncInpatientBillings();
        return saved;
    }

    public InpatientBilling createBillingRecord(Inpatient inpatient) {
        return finalizeBillingOnDischarge(inpatient.getPatientId(), inpatient.getPatientName(), null, inpatient.getWard(), inpatient.getAdmissionDate(), inpatient.getDischargeDate());
    }

    public InpatientBilling processPayment(String invoiceId, String paymentMethod) {
        InpatientBilling billing = getBillingByInvoiceId(invoiceId);
        billing.setPaymentMethod(paymentMethod != null ? paymentMethod : "Cash");
        billing.setStatus("Paid");
        return repository.save(billing);
    }

    public InpatientBilling useInsuranceForBilling(String invoiceId) {
        InpatientBilling billing = getBillingByInvoiceId(invoiceId);
        billing.setStatus("Insurance Pending");
        return repository.save(billing);
    }

    public void syncInsuranceUpdate(String invoiceId, BigDecimal approvedAmount, BigDecimal remainingBalance, String status) {
        Optional<InpatientBilling> billingOpt = repository.findByInvoiceId(invoiceId);
        if (billingOpt.isPresent()) {
            InpatientBilling billing = billingOpt.get();
            if ("Rejected".equals(status)) {
                billing.setStatus("Pending");
            } else if ("Approved".equals(status) || "Partially Approved".equals(status)) {
                billing.setStatus("Paid");
            } else {
                billing.setStatus("Insurance Pending");
            }
            repository.save(billing);
        }
    }

    public InpatientBilling updatePaymentStatus(String invoiceId, String paymentMethod, String status) {
        InpatientBilling billing = getBillingByInvoiceId(invoiceId);
        if (paymentMethod != null && !paymentMethod.isBlank()) {
            billing.setPaymentMethod(paymentMethod);
        }
        if (status != null && !status.isBlank()) {
            billing.setStatus(status);
        }
        return repository.save(billing);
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

    public String createNursingChargesJson(List<com.hms.Backend.nurse.model.NurseExtraService> services) {
        ArrayNode arr = mapper.createArrayNode();
        if (services != null) {
            for (com.hms.Backend.nurse.model.NurseExtraService s : services) {
                ObjectNode node = mapper.createObjectNode();
                node.put("serviceName", s.getServiceType() != null ? s.getServiceType() : "Nurse Service");
                node.put("nurseName", s.getNurseName() != null ? s.getNurseName() : "Staff Nurse");
                node.put("unitPrice", s.getUnitPrice() != null ? s.getUnitPrice() : BigDecimal.ZERO);
                node.put("quantity", s.getQuantity() != null ? s.getQuantity() : 1);
                node.put("totalAmount", s.getTotalPrice() != null ? s.getTotalPrice() : BigDecimal.ZERO);
                node.put("date", s.getCreatedAt() != null ? s.getCreatedAt().toString() : "");
                arr.add(node);
            }
        }
        return arr.toString();
    }
}
