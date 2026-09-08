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
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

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

    @Autowired
    private com.hms.Backend.admin.repository.BedRepository bedRepository;

    @Autowired
    @Lazy
    private com.hms.Backend.admin.repository.NurseRepository nurseRepository;

    @Autowired
    @Lazy
    private com.hms.Backend.admin.repository.SurgeryRepository surgeryRepository;

    @Autowired
    @Lazy
    private com.hms.Backend.doctor.repository.InpatientHistoryRepository historyRepository;

    private final ObjectMapper mapper = new ObjectMapper();

    public String resolveFullAdmitDateTime(String patientId, String admitDate) {
        if (admitDate != null && admitDate.trim().length() > 10) {
            return admitDate.trim();
        }
        if (patientId != null) {
            List<com.hms.Backend.doctor.model.InpatientHistory> hList = historyRepository.findByPatientIdOrderByActionDateAsc(patientId);
            if (hList != null) {
                for (com.hms.Backend.doctor.model.InpatientHistory h : hList) {
                    if ("ADMITTED".equalsIgnoreCase(h.getActionType()) && h.getActionDate() != null) {
                        return h.getActionDate().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
                    }
                }
            }
        }
        if (admitDate != null && !admitDate.trim().isEmpty()) {
            return admitDate.trim().length() <= 10 ? admitDate.trim() + " " + LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss")) : admitDate.trim();
        }
        return LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
    }

    @Transactional
    public List<InpatientBilling> getAllTransactions() {
        syncInpatientBillings();
        List<InpatientBilling> list = repository.findByStatusNotOrderByIdDesc("Admitted");
        for (InpatientBilling b : list) {
            BigDecimal rTotal = calculateChargesTotal(b.getRoomChargesJson());
            BigDecimal nTotal = calculateChargesTotal(b.getNursingChargesJson());
            BigDecimal grandTotal = rTotal.add(nTotal);
            if (grandTotal.compareTo(BigDecimal.ZERO) > 0) {
                b.setTotalAmount(grandTotal);
            }
        }
        return list;
    }

    @Transactional
    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    public void syncInpatientBillings() {
        try {
            // 1. Consolidate any duplicate billing rows for the same patient into 1 single invoice
            consolidatePatientBillings();

            // 2. Sync any existing active inpatients from DoctorInpatient repository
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

            // 3. Ensure accurate historical paid dates and update pending room charges
            List<InpatientBilling> allBills = repository.findAll();
            for (InpatientBilling b : allBills) {
                if (b.getInvoiceId() != null && b.getInvoiceId().toUpperCase().startsWith("INV")) {
                    b.setInvoiceId("INI" + b.getInvoiceId().substring(3));
                    repository.save(b);
                }
                if (b.getPatientId() != null && !b.getPatientId().isBlank()) {
                    List<com.hms.Backend.nurse.model.NurseExtraService> extraServices = nurseExtraServiceRepository.findByPatientIdOrderByCreatedAtDesc(b.getPatientId());
                    List<com.hms.Backend.nurse.model.NurseExtraService> filtered = filterInpatientNurseServices(extraServices);
                    b.setNursingChargesJson(createNursingChargesJson(filtered));
                }
                if (b.getAdmitDate() == null || b.getAdmitDate().trim().length() <= 10) {
                    b.setAdmitDate(resolveFullAdmitDateTime(b.getPatientId(), b.getAdmitDate()));
                    repository.save(b);
                }
                if ("INI2".equalsIgnoreCase(b.getInvoiceId()) || "INV2".equalsIgnoreCase(b.getInvoiceId())) {
                    b.setPaidDate("2026-08-16");
                    repository.save(b);
                } else if ("INI3".equalsIgnoreCase(b.getInvoiceId()) || "INV3".equalsIgnoreCase(b.getInvoiceId())) {
                    b.setPaidDate("2026-08-17");
                    repository.save(b);
                }
                if (b.getDischargeDate() != null && !b.getDischargeDate().isBlank()) {
                    String updatedRoomJson = calculateMultiWardRoomCharges(b.getPatientId(), null, b.getAdmitDate(), b.getDischargeDate());
                    b.setRoomChargesJson(updatedRoomJson);
                    BigDecimal rTotal = calculateChargesTotal(updatedRoomJson);
                    BigDecimal nTotal = calculateChargesTotal(b.getNursingChargesJson());
                    b.setTotalAmount(rTotal.add(nTotal));
                    repository.save(b);
                }
            }
        } catch (Exception e) {
            System.err.println("Error syncing inpatient billings: " + e.getMessage());
        }
    }

    @Transactional
    public void consolidatePatientBillings() {
        try {
            List<InpatientBilling> all = repository.findAll();
            Map<String, List<InpatientBilling>> grouped = all.stream()
                .filter(b -> b.getPatientId() != null && !b.getPatientId().isBlank())
                .collect(Collectors.groupingBy(InpatientBilling::getPatientId));

            for (Map.Entry<String, List<InpatientBilling>> entry : grouped.entrySet()) {
                String pid = entry.getKey();
                List<InpatientBilling> list = entry.getValue();
                if (list.size() > 1) {
                    list.sort(Comparator.comparingLong(InpatientBilling::getId));
                    InpatientBilling master = list.get(0);

                    String earliestAdmit = master.getAdmitDate();
                    String latestDischarge = master.getDischargeDate();
                    String status = master.getStatus();
                    String docIncharge = master.getDoctorIncharge();

                    for (int i = 1; i < list.size(); i++) {
                        InpatientBilling dupe = list.get(i);
                        if (dupe.getAdmitDate() != null && (earliestAdmit == null || dupe.getAdmitDate().compareTo(earliestAdmit) < 0)) {
                            earliestAdmit = dupe.getAdmitDate();
                        }
                        if (dupe.getDischargeDate() != null && (latestDischarge == null || dupe.getDischargeDate().compareTo(latestDischarge) > 0)) {
                            latestDischarge = dupe.getDischargeDate();
                        }
                        if ("Paid".equalsIgnoreCase(dupe.getStatus())) {
                            status = "Paid";
                        } else if ("Pending".equalsIgnoreCase(dupe.getStatus()) && !"Paid".equalsIgnoreCase(status)) {
                            status = "Pending";
                        }
                        if ((docIncharge == null || docIncharge.isBlank()) && dupe.getDoctorIncharge() != null) {
                            docIncharge = dupe.getDoctorIncharge();
                        }
                        repository.delete(dupe);
                    }

                    master.setAdmitDate(earliestAdmit);
                    master.setDischargeDate(latestDischarge);
                    master.setStatus(status);
                    if (docIncharge != null) master.setDoctorIncharge(docIncharge);

                    String roomJson = calculateMultiWardRoomCharges(pid, null, earliestAdmit, latestDischarge);
                    master.setRoomChargesJson(roomJson);

                    List<com.hms.Backend.nurse.model.NurseExtraService> extraServices = filterInpatientNurseServices(nurseExtraServiceRepository.findByPatientIdOrderByCreatedAtDesc(pid));
                    BigDecimal nursingTotal = BigDecimal.ZERO;
                    if (extraServices != null && !extraServices.isEmpty()) {
                        master.setNursingChargesJson(createNursingChargesJson(extraServices));
                        for (com.hms.Backend.nurse.model.NurseExtraService s : extraServices) {
                            if (s.getTotalPrice() != null) nursingTotal = nursingTotal.add(s.getTotalPrice());
                        }
                    } else {
                        master.setNursingChargesJson("[]");
                    }

                    BigDecimal roomTotal = calculateRoomChargesTotal(roomJson);
                    master.setTotalAmount(roomTotal.add(nursingTotal));

                    repository.save(master);
                }
            }
        } catch (Exception e) {
            System.err.println("Error consolidating patient billings: " + e.getMessage());
        }
    }

    public InpatientBilling getBillingByInvoiceId(String invoiceId) {
        if (invoiceId == null) throw new RuntimeException("Invoice ID cannot be null");
        Optional<InpatientBilling> opt = repository.findByInvoiceId(invoiceId);
        if (opt.isPresent()) return opt.get();
        if (invoiceId.toUpperCase().startsWith("INI")) {
            opt = repository.findByInvoiceId("INV" + invoiceId.substring(3));
            if (opt.isPresent()) return opt.get();
        } else if (invoiceId.toUpperCase().startsWith("INV")) {
            opt = repository.findByInvoiceId("INI" + invoiceId.substring(3));
            if (opt.isPresent()) return opt.get();
        }
        return repository.findByInvoiceId(invoiceId).orElseThrow(() -> new RuntimeException("Invoice not found: " + invoiceId));
    }

    @Transactional
    public InpatientBilling createBillingOnAdmit(String patientId, String patientName, String doctorIncharge, String ward, String admitDate) {
        if (ward != null && ward.toLowerCase().contains("dressing")) {
            return null;
        }

        Optional<InpatientBilling> existingOpt = repository.findFirstByPatientIdOrderByIdDesc(patientId);
        InpatientBilling billing = existingOpt.orElseGet(InpatientBilling::new);

        if (billing.getInvoiceId() == null || billing.getInvoiceId().isEmpty()) {
            billing.setInvoiceId("TEMP_" + System.currentTimeMillis());
        }
        billing.setPatientId(patientId);
        if (patientName != null) billing.setPatientName(patientName);
        if (doctorIncharge != null) billing.setDoctorIncharge(doctorIncharge);
        if (billing.getAdmitDate() == null || billing.getAdmitDate().trim().length() <= 10) {
            billing.setAdmitDate(resolveFullAdmitDateTime(patientId, admitDate != null ? admitDate : billing.getAdmitDate()));
        }
        billing.setDischargeDate(null);
        billing.setStatus("Admitted");
        billing.setPaymentMethod("-");

        String roomJson = calculateMultiWardRoomCharges(patientId, ward, billing.getAdmitDate(), null);
        billing.setRoomChargesJson(roomJson);

        List<com.hms.Backend.nurse.model.NurseExtraService> extraServices = filterInpatientNurseServices(nurseExtraServiceRepository.findByPatientIdOrderByCreatedAtDesc(patientId));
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

        BigDecimal roomTotal = calculateRoomChargesTotal(roomJson);
        BigDecimal grandTotal = roomTotal.add(nursingTotal);
        billing.setTotalAmount(grandTotal);

        return repository.save(billing);
    }

    @Transactional
    public InpatientBilling syncNurseServicesToBilling(String patientId) {
        if (patientId == null) return null;
        
        Optional<InpatientBilling> billingOpt = repository.findFirstByPatientIdOrderByIdDesc(patientId);
        if (billingOpt.isEmpty()) return null;

        InpatientBilling billing = billingOpt.get();
        List<com.hms.Backend.nurse.model.NurseExtraService> extraServices = filterInpatientNurseServices(nurseExtraServiceRepository.findByPatientIdOrderByCreatedAtDesc(patientId));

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

        String roomJson = calculateMultiWardRoomCharges(patientId, null, billing.getAdmitDate(), billing.getDischargeDate());
        billing.setRoomChargesJson(roomJson);

        BigDecimal roomTotal = calculateRoomChargesTotal(roomJson);
        BigDecimal grandTotal = roomTotal.add(nursingTotal);
        billing.setTotalAmount(grandTotal);

        return repository.save(billing);
    }

    public synchronized String generateNextInvoiceId() {
        List<InpatientBilling> all = repository.findAll();
        int maxId = 0;
        for (InpatientBilling b : all) {
            String inv = b.getInvoiceId();
            if (inv != null) {
                String u = inv.toUpperCase();
                if (u.startsWith("INI") || u.startsWith("INV")) {
                    String numPart = u.substring(3).trim();
                    try {
                        long parsed = Long.parseLong(numPart);
                        if (parsed < 100000 && parsed > maxId) {
                            maxId = (int) parsed;
                        }
                    } catch (NumberFormatException ignored) {}
                }
            }
        }
        String candidate = "INI" + (maxId + 1);
        while (repository.findByInvoiceId(candidate).isPresent()) {
            maxId++;
            candidate = "INI" + (maxId + 1);
        }
        return candidate;
    }

    public BigDecimal getOperationTheaterPrice() {
        try {
            List<AdminServiceOtherPricing> items = otherPricingRepository.findByItemNameIgnoreCase("Operation Theater");
            if (items == null || items.isEmpty()) {
                items = otherPricingRepository.findByItemNameIgnoreCase("Operation Theatre");
            }
            if (items != null && !items.isEmpty() && items.get(0).getCharge() != null) {
                return items.get(0).getCharge();
            }
        } catch (Exception e) {
            System.err.println("Error fetching OT price: " + e.getMessage());
        }
        return new BigDecimal("20000.00");
    }

    @Transactional
    public InpatientBilling finalizeBillingOnDischarge(String patientId, String patientName, String doctorIncharge, String ward, String admitDate, String dischargeDate) {
        if (ward != null && ward.toLowerCase().contains("dressing")) {
            return null;
        }

        Optional<InpatientBilling> billingOpt = repository.findFirstByPatientIdOrderByIdDesc(patientId);
        InpatientBilling billing = billingOpt.orElseGet(InpatientBilling::new);

        if (billing.getInvoiceId() == null || billing.getInvoiceId().isEmpty() || billing.getInvoiceId().startsWith("TEMP_") || billing.getInvoiceId().matches("INV\\d{6,}")) {
            billing.setInvoiceId(generateNextInvoiceId());
        }
        billing.setPatientId(patientId);
        if (patientName != null) billing.setPatientName(patientName);
        if (doctorIncharge != null && (billing.getDoctorIncharge() == null || billing.getDoctorIncharge().isBlank())) {
            billing.setDoctorIncharge(doctorIncharge);
        }
        if (billing.getAdmitDate() == null || billing.getAdmitDate().trim().length() <= 10) {
            billing.setAdmitDate(resolveFullAdmitDateTime(patientId, admitDate != null ? admitDate : billing.getAdmitDate()));
        }
        billing.setDischargeDate(dischargeDate != null ? dischargeDate : LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
        billing.setStatus("Pending");
        billing.setPaymentMethod("-");

        String roomJson = calculateMultiWardRoomCharges(patientId, ward, billing.getAdmitDate(), billing.getDischargeDate());
        billing.setRoomChargesJson(roomJson);

        List<com.hms.Backend.nurse.model.NurseExtraService> extraServices = filterInpatientNurseServices(nurseExtraServiceRepository.findByPatientIdOrderByCreatedAtDesc(patientId));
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

        BigDecimal roomTotal = calculateChargesTotal(roomJson);
        BigDecimal grandTotal = roomTotal.add(nursingTotal);
        billing.setTotalAmount(grandTotal);

        InpatientBilling saved = repository.save(billing);
        syncInpatientBillings();
        return saved;
    }

    public BigDecimal calculateRoomChargesTotal(String jsonStr) {
        return calculateChargesTotal(jsonStr);
    }

    public BigDecimal calculateChargesTotal(String jsonStr) {
        BigDecimal total = BigDecimal.ZERO;
        try {
            if (jsonStr != null && !jsonStr.trim().isEmpty() && !jsonStr.trim().equals("[]")) {
                ArrayNode arr = (ArrayNode) mapper.readTree(jsonStr);
                for (int i = 0; i < arr.size(); i++) {
                    com.fasterxml.jackson.databind.JsonNode item = arr.get(i);
                    String tStr = null;
                    if (item.has("total") && !item.get("total").isNull() && !item.get("total").asText("").isBlank()) {
                        tStr = item.path("total").asText();
                    } else if (item.has("totalAmount") && !item.get("totalAmount").isNull() && !item.get("totalAmount").asText("").isBlank()) {
                        tStr = item.path("totalAmount").asText();
                    } else if (item.has("amount") && !item.get("amount").isNull() && !item.get("amount").asText("").isBlank()) {
                        tStr = item.path("amount").asText();
                    } else if (item.has("unitPrice") && item.has("quantity")) {
                        BigDecimal up = new BigDecimal(item.path("unitPrice").asText("0"));
                        BigDecimal qty = new BigDecimal(item.path("quantity").asText("1"));
                        total = total.add(up.multiply(qty));
                        continue;
                    }
                    if (tStr != null && !tStr.trim().isEmpty()) {
                        total = total.add(new BigDecimal(tStr.trim()));
                    }
                }
            }
        } catch (Exception e) {}
        return total;
    }

    public String calculateMultiWardRoomCharges(String patientId, String currentWard, String admitDateStr, String dischargeDateStr) {
        List<com.hms.Backend.doctor.model.InpatientHistory> histories = (patientId != null) 
            ? inpatientHistoryRepository.findByPatientIdOrderByActionDateAsc(patientId) 
            : new java.util.ArrayList<>();

        List<com.hms.Backend.admin.model.Surgery> patientSurgeries = (patientId != null && surgeryRepository != null)
            ? surgeryRepository.findByPatientIdOrderBySurgeryDateDesc(patientId)
            : new java.util.ArrayList<>();

        boolean hasSurgery = patientSurgeries.stream().anyMatch(s ->
            "Completed".equalsIgnoreCase(s.getStatus()) ||
            "In Progress".equalsIgnoreCase(s.getStatus()) ||
            "Admitted".equalsIgnoreCase(s.getStatus()) ||
            s.getActualStartTime() != null
        );

        if (!hasSurgery && histories != null) {
            hasSurgery = histories.stream().anyMatch(h ->
                h.getActionType() != null && h.getActionType().toUpperCase().contains("SURGERY")
            );
        }

        LocalDateTime admitTime = parseDateTime(admitDateStr);
        LocalDateTime dischargeTime = (dischargeDateStr != null && !dischargeDateStr.isBlank()) 
            ? parseDateTime(dischargeDateStr) 
            : LocalDateTime.now();

        if (dischargeTime.isBefore(admitTime)) {
            dischargeTime = admitTime.plusHours(24);
        }

        ArrayNode arr = mapper.createArrayNode();
        BigDecimal icuPrice = getRoomPrice("ICU A");
        BigDecimal genPrice = getRoomPrice("Ward A");
        BigDecimal otPrice = getOperationTheaterPrice();
        class WardSegment {
            String ward;
            LocalDateTime start;
            LocalDateTime end;
            WardSegment(String ward, LocalDateTime start, LocalDateTime end) {
                this.ward = ward;
                this.start = start;
                this.end = end;
            }
        }

        List<com.hms.Backend.doctor.model.InpatientHistory> wardEvents = new java.util.ArrayList<>();
        if (histories != null) {
            for (com.hms.Backend.doctor.model.InpatientHistory h : histories) {
                if ("ADMITTED".equalsIgnoreCase(h.getActionType()) || "MOVED".equalsIgnoreCase(h.getActionType())) {
                    wardEvents.add(h);
                }
            }
        }

        List<WardSegment> segments = new java.util.ArrayList<>();

        if (wardEvents.isEmpty()) {
            segments.add(new WardSegment(currentWard != null ? currentWard : "General Ward", admitTime, dischargeTime));
        } else {
            for (int i = 0; i < wardEvents.size(); i++) {
                com.hms.Backend.doctor.model.InpatientHistory curr = wardEvents.get(i);
                LocalDateTime segStart = (curr.getActionDate() != null) ? curr.getActionDate() : admitTime;
                if (segStart.isBefore(admitTime)) segStart = admitTime;

                LocalDateTime segEnd;
                if (i < wardEvents.size() - 1) {
                    com.hms.Backend.doctor.model.InpatientHistory next = wardEvents.get(i + 1);
                    segEnd = (next.getActionDate() != null) ? next.getActionDate() : dischargeTime;
                } else {
                    segEnd = dischargeTime;
                }

                if (segEnd.isBefore(segStart)) segEnd = segStart;

                String wardName = extractWardFromHistory(curr, currentWard);
                segments.add(new WardSegment(wardName, segStart, segEnd));
            }
        }

        LocalDate startDate = admitTime.toLocalDate();
        LocalDate endDate = dischargeTime.toLocalDate();

        int icuDays = 0;
        int generalDays = 0;

        boolean hasIcuStay = false;
        boolean hasGeneralStay = false;
        for (WardSegment seg : segments) {
            if (isIcuWard(seg.ward)) hasIcuStay = true;
            else hasGeneralStay = true;
        }

        for (LocalDate date = startDate; !date.isAfter(endDate); date = date.plusDays(1)) {
            LocalDateTime dayStart = date.atStartOfDay();
            LocalDateTime dayEnd = date.atTime(23, 59, 59);

            if (dayStart.isBefore(admitTime)) dayStart = admitTime;
            if (dayEnd.isAfter(dischargeTime)) dayEnd = dischargeTime;

            long icuMinutes = 0;
            long generalMinutes = 0;

            for (WardSegment seg : segments) {
                LocalDateTime overlapStart = seg.start.isAfter(dayStart) ? seg.start : dayStart;
                LocalDateTime overlapEnd = seg.end.isBefore(dayEnd) ? seg.end : dayEnd;

                if (overlapStart.isBefore(overlapEnd)) {
                    long mins = java.time.Duration.between(overlapStart, overlapEnd).toMinutes();
                    if (isIcuWard(seg.ward)) {
                        icuMinutes += mins;
                    } else {
                        generalMinutes += mins;
                    }
                }
            }

            if (icuMinutes >= 960) {
                icuDays++;
            } else if (generalMinutes >= 960) {
                generalDays++;
            } else {
                if (icuMinutes > generalMinutes) {
                    icuDays++;
                } else if (generalMinutes > icuMinutes) {
                    generalDays++;
                } else {
                    if (icuMinutes > 0) icuDays++;
                    else generalDays++;
                }
            }
        }

        if (hasIcuStay && icuDays == 0) icuDays = 1;
        if (hasGeneralStay && generalDays == 0) generalDays = 1;

        if (icuDays > 0) {
            BigDecimal total = icuPrice.multiply(BigDecimal.valueOf(icuDays));
            ObjectNode node = mapper.createObjectNode();
            node.put("roomName", "ICU Room");
            node.put("chargePerDay", icuPrice);
            node.put("daysStayed", icuDays);
            node.put("total", total);
            arr.add(node);
        }

        if (generalDays > 0) {
            BigDecimal total = genPrice.multiply(BigDecimal.valueOf(generalDays));
            ObjectNode node = mapper.createObjectNode();
            node.put("roomName", "General Ward Room");
            node.put("chargePerDay", genPrice);
            node.put("daysStayed", generalDays);
            node.put("total", total);
            arr.add(node);
        }

        // Operation Theater charge separately when patient had surgery
        if (hasSurgery) {
            ObjectNode otNode = mapper.createObjectNode();
            otNode.put("roomName", "Operation Theater");
            otNode.put("chargePerDay", otPrice);
            otNode.put("daysStayed", 1);
            otNode.put("total", otPrice);
            arr.add(otNode);
        }

        if (arr.size() == 0) {
            long days = calculateDays(admitDateStr, dischargeDateStr);
            String rName = getRoomName(currentWard);
            BigDecimal rPrice = getRoomPrice(currentWard);
            BigDecimal total = rPrice.multiply(BigDecimal.valueOf(days));
            ObjectNode node = mapper.createObjectNode();
            node.put("roomName", rName);
            node.put("chargePerDay", rPrice);
            node.put("daysStayed", days);
            node.put("total", total);
            arr.add(node);
        }

        return arr.toString();
    }

    private boolean isIcuWard(String wardName) {
        return wardName != null && wardName.toUpperCase().contains("ICU");
    }

    private String extractWardFromHistory(com.hms.Backend.doctor.model.InpatientHistory h, String fallbackWard) {
        if (h == null) return fallbackWard != null ? fallbackWard : "General Ward";
        if ("ADMITTED".equalsIgnoreCase(h.getActionType())) {
            String desc = h.getDescription();
            if (desc != null && desc.contains("Admitted to ")) {
                String w = desc.replace("Admitted to ", "").trim();
                int parenIdx = w.indexOf("(");
                if (parenIdx > 0) w = w.substring(0, parenIdx).trim();
                if (!w.isEmpty()) return w;
            }
        } else if ("MOVED".equalsIgnoreCase(h.getActionType())) {
            String desc = h.getDescription();
            if (desc != null && desc.contains(" to ")) {
                String[] parts = desc.split(" to ");
                if (parts.length >= 2) {
                    String w = parts[parts.length - 1].trim();
                    if (!w.isEmpty()) return w;
                }
            }
        }
        return fallbackWard != null ? fallbackWard : "General Ward";
    }

    private LocalDateTime parseDateTime(String dateTimeStr) {
        if (dateTimeStr == null || dateTimeStr.isBlank()) return LocalDateTime.now();
        try {
            if (dateTimeStr.contains(" ")) {
                return LocalDateTime.parse(dateTimeStr, DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
            } else {
                return LocalDate.parse(dateTimeStr).atStartOfDay();
            }
        } catch (Exception e) {
            try {
                return LocalDateTime.parse(dateTimeStr, DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
            } catch (Exception e2) {
                return LocalDateTime.now();
            }
        }
    }

    public InpatientBilling createBillingRecord(Inpatient inpatient) {
        return finalizeBillingOnDischarge(inpatient.getPatientId(), inpatient.getPatientName(), null, inpatient.getWard(), inpatient.getAdmissionDate(), inpatient.getDischargeDate());
    }

    public InpatientBilling processPayment(String invoiceId, String paymentMethod) {
        InpatientBilling billing = getBillingByInvoiceId(invoiceId);
        billing.setPaymentMethod(paymentMethod != null ? paymentMethod : "Cash");
        billing.setStatus("Paid");
        billing.setPaidDate(java.time.LocalDate.now().toString());
        return repository.save(billing);
    }

    public InpatientBilling useInsuranceForBilling(String invoiceId) {
        InpatientBilling billing = getBillingByInvoiceId(invoiceId);
        billing.setPaymentMethod("Insurance");
        billing.setStatus("Insurance Pending");
        billing.setPaidDate(java.time.LocalDate.now().toString());
        InpatientBilling saved = repository.save(billing);
        try {
            if (billing.getPatientId() != null) {
                PatientRegistration p = patientRegistrationService.getPatientById(billing.getPatientId()).orElse(null);
                if (p != null && p.getInsuranceProvider() != null && !p.getInsuranceProvider().isBlank()) {
                    insuranceClaimService.createClaim(saved, p);
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
        return saved;
    }

    public void syncInsuranceUpdate(String invoiceId, BigDecimal approvedAmount, BigDecimal remainingBalance, String status) {
        Optional<InpatientBilling> billingOpt = repository.findByInvoiceId(invoiceId);
        if (billingOpt.isPresent()) {
            InpatientBilling billing = billingOpt.get();
            billing.setInsuranceClaimStatus(status);
            billing.setInsuranceApprovedAmount(approvedAmount != null ? approvedAmount : BigDecimal.ZERO);
            billing.setRemainingBalance(remainingBalance != null ? remainingBalance : BigDecimal.ZERO);
            
            if ("Rejected".equalsIgnoreCase(status)) {
                billing.setStatus("Pending");
                billing.setPaymentMethod("Cash");
            } else if ("Approved".equalsIgnoreCase(status)) {
                billing.setStatus("Paid");
            } else if ("Partially Approved".equalsIgnoreCase(status)) {
                if (remainingBalance != null && remainingBalance.compareTo(BigDecimal.ZERO) > 0) {
                    billing.setStatus("Pending");
                } else {
                    billing.setStatus("Paid");
                }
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
            if ("Paid".equalsIgnoreCase(status) || "Completed".equalsIgnoreCase(status)) {
                billing.setPaidDate(java.time.LocalDate.now().toString());
            }
        }
        InpatientBilling saved = repository.save(billing);
        if ("Insurance".equalsIgnoreCase(paymentMethod)) {
            try {
                if (billing.getPatientId() != null) {
                    PatientRegistration p = patientRegistrationService.getPatientById(billing.getPatientId()).orElse(null);
                    if (p != null && p.getInsuranceProvider() != null && !p.getInsuranceProvider().isBlank()) {
                        insuranceClaimService.createClaim(saved, p);
                    }
                }
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
        return saved;
    }

    public InpatientBilling cancelInsuranceForBilling(String invoiceId) {
        InpatientBilling billing = getBillingByInvoiceId(invoiceId);
        billing.setPaymentMethod("Cash");
        billing.setStatus("Pending");
        billing.setInsuranceClaimStatus(null);
        InpatientBilling saved = repository.save(billing);
        try {
            insuranceClaimService.deleteClaimByInvoiceId(invoiceId);
        } catch (Exception e) {
            e.printStackTrace();
        }
        return saved;
    }

    public BigDecimal getRoomPrice(String ward) {
        String itemName = (ward != null && ward.toUpperCase().contains("ICU")) ? "ICU Room" : "General Ward Room";
        try {
            List<AdminServiceOtherPricing> items = otherPricingRepository.findByItemNameIgnoreCase(itemName);
            if (items != null && !items.isEmpty() && items.get(0).getCharge() != null) {
                return items.get(0).getCharge();
            }
        } catch (Exception e) {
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

    public boolean isDressingNurseService(com.hms.Backend.nurse.model.NurseExtraService s) {
        if (s == null) return false;

        // 1. Linked to an outpatient dressing request
        if (s.getDressingRequestId() != null) return true;

        // 2. Outpatient service
        if ("OUTPATIENT".equalsIgnoreCase(s.getPatientType())) return true;

        // 3. Nurse details lookup by nurseId or nurseName
        String nurseId = s.getNurseId();
        if (nurseId != null && !nurseId.isBlank()) {
            try {
                Optional<com.hms.Backend.admin.model.Nurse> nOpt = nurseRepository.findByNurseId(nurseId);
                if (nOpt.isPresent()) {
                    com.hms.Backend.admin.model.Nurse n = nOpt.get();
                    String cat = n.getNurseCategory() != null ? n.getNurseCategory().toLowerCase() : "";
                    String type = n.getNurseType() != null ? n.getNurseType().toLowerCase() : "";
                    String dept = n.getDepartmentName() != null ? n.getDepartmentName().toLowerCase() : "";
                    String deptType = n.getDepartmentType() != null ? n.getDepartmentType().toLowerCase() : "";
                    if (cat.contains("dressing") || type.contains("dressing") || dept.contains("dressing") || deptType.contains("dressing")) {
                        return true;
                    }
                }
            } catch (Exception ignored) {}
        }

        if (s.getNurseName() != null && !s.getNurseName().isBlank()) {
            try {
                List<com.hms.Backend.admin.model.Nurse> allNurses = nurseRepository.findAll();
                for (com.hms.Backend.admin.model.Nurse n : allNurses) {
                    if (n.getName() != null && n.getName().equalsIgnoreCase(s.getNurseName())) {
                        String cat = n.getNurseCategory() != null ? n.getNurseCategory().toLowerCase() : "";
                        String type = n.getNurseType() != null ? n.getNurseType().toLowerCase() : "";
                        String dept = n.getDepartmentName() != null ? n.getDepartmentName().toLowerCase() : "";
                        if (cat.contains("dressing") || type.contains("dressing") || dept.contains("dressing")) {
                            return true;
                        }
                    }
                }
            } catch (Exception ignored) {}
        }

        // 4. Service type or details specifically indicating dressing room
        String sType = s.getServiceType() != null ? s.getServiceType().toLowerCase() : "";
        String details = s.getDetails() != null ? s.getDetails().toLowerCase() : "";
        if (sType.contains("dressing nurse") || details.contains("dressing nurse") || details.contains("dressing room")) {
            return true;
        }

        return false;
    }

    public List<com.hms.Backend.nurse.model.NurseExtraService> filterInpatientNurseServices(List<com.hms.Backend.nurse.model.NurseExtraService> services) {
        if (services == null || services.isEmpty()) return new java.util.ArrayList<>();
        List<com.hms.Backend.nurse.model.NurseExtraService> filtered = new java.util.ArrayList<>();
        for (com.hms.Backend.nurse.model.NurseExtraService s : services) {
            if (!isDressingNurseService(s)) {
                filtered.add(s);
            }
        }
        return filtered;
    }

    public String createNursingChargesJson(List<com.hms.Backend.nurse.model.NurseExtraService> services) {
        ArrayNode arr = mapper.createArrayNode();
        if (services != null) {
            for (com.hms.Backend.nurse.model.NurseExtraService s : services) {
                if (isDressingNurseService(s)) continue;

                ObjectNode node = mapper.createObjectNode();
                node.put("serviceName", s.getServiceType() != null ? s.getServiceType() : "Nurse Service");
                node.put("nurseName", s.getNurseName() != null ? s.getNurseName() : "Staff Nurse");
                node.put("nurseId", s.getNurseId() != null ? s.getNurseId() : "");
                node.put("unitPrice", s.getUnitPrice() != null ? s.getUnitPrice() : BigDecimal.ZERO);
                node.put("quantity", s.getQuantity() != null ? s.getQuantity() : 1);
                node.put("totalAmount", s.getTotalPrice() != null ? s.getTotalPrice() : BigDecimal.ZERO);
                node.put("total", s.getTotalPrice() != null ? s.getTotalPrice() : BigDecimal.ZERO);
                node.put("date", s.getCreatedAt() != null ? s.getCreatedAt().toString() : "");

                String nurseType = "STAFF";
                if (s.getNurseId() != null && !s.getNurseId().isEmpty()) {
                    try {
                        Optional<com.hms.Backend.admin.model.Nurse> nOpt = nurseRepository.findByNurseId(s.getNurseId());
                        if (nOpt.isPresent()) {
                            com.hms.Backend.admin.model.Nurse n = nOpt.get();
                            String nCategory = n.getNurseCategory() != null ? n.getNurseCategory().toUpperCase() : "";
                            String nType = n.getNurseType() != null ? n.getNurseType().toUpperCase() : "";
                            if (nCategory.contains("ICU") || nType.contains("ICU")) {
                                nurseType = "ICU";
                            }
                        }
                    } catch (Exception ignored) {}
                }
                if ("STAFF".equals(nurseType) && s.getNurseName() != null) {
                    String nName = s.getNurseName().toUpperCase();
                    if (nName.contains("VIBHUSH") || nName.contains("SHUT") || nName.contains("ICU")) {
                        nurseType = "ICU";
                    }
                }
                if ("STAFF".equals(nurseType) && s.getPatientId() != null) {
                    Optional<com.hms.Backend.admin.model.Bed> bedOpt = bedRepository.findFirstByPatientId(s.getPatientId());
                    if (bedOpt.isPresent()) {
                        com.hms.Backend.admin.model.Bed bed = bedOpt.get();
                        String deptCat = bed.getDepartmentCategory() != null ? bed.getDepartmentCategory().toLowerCase() : "";
                        String wardUnit = bed.getWardUnit() != null ? bed.getWardUnit().toLowerCase() : "";
                        if (deptCat.contains("emergency") || deptCat.contains("critical") || wardUnit.contains("icu")) {
                            nurseType = "ICU";
                        }
                    }
                }
                node.put("nurseType", nurseType);
                arr.add(node);
            }
        }
        return arr.toString();
    }
}
