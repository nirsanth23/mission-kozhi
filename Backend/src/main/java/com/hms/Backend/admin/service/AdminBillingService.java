package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.*;
import com.hms.Backend.admin.model.AdminInvoice;
import com.hms.Backend.admin.model.AdminInvoiceItem;
import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.model.AdminTransaction;
import com.hms.Backend.admin.repository.AdminInvoiceRepository;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import com.hms.Backend.admin.repository.AdminTransactionRepository;
import com.hms.Backend.pharmacist.repository.PrescriptionRepository;
import com.hms.Backend.receptionist.repository.ConsultationBillingRepository;
import com.hms.Backend.receptionist.repository.LabBillingRepository;
import com.hms.Backend.receptionist.repository.LabTestPaymentRepository;
import com.hms.Backend.receptionist.repository.NurseServicePaymentRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminBillingService {

    private final AdminInvoiceRepository invoiceRepository;
    private final AdminTransactionRepository transactionRepository;
    private final AdminNotificationRepository notificationRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final ConsultationBillingRepository consultationBillingRepository;
    private final LabBillingRepository labBillingRepository;
    private final LabTestPaymentRepository labTestPaymentRepository;
    private final NurseServicePaymentRepository nurseServicePaymentRepository;
    private final com.hms.Backend.receptionist.repository.InpatientBillingRepository inpatientBillingRepository;

    public AdminBillingService(AdminInvoiceRepository invoiceRepository,
                               AdminTransactionRepository transactionRepository,
                               AdminNotificationRepository notificationRepository,
                               PrescriptionRepository prescriptionRepository,
                               ConsultationBillingRepository consultationBillingRepository,
                               LabBillingRepository labBillingRepository,
                               LabTestPaymentRepository labTestPaymentRepository,
                               NurseServicePaymentRepository nurseServicePaymentRepository,
                               com.hms.Backend.receptionist.repository.InpatientBillingRepository inpatientBillingRepository) {
        this.invoiceRepository = invoiceRepository;
        this.transactionRepository = transactionRepository;
        this.notificationRepository = notificationRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.consultationBillingRepository = consultationBillingRepository;
        this.labBillingRepository = labBillingRepository;
        this.labTestPaymentRepository = labTestPaymentRepository;
        this.nurseServicePaymentRepository = nurseServicePaymentRepository;
        this.inpatientBillingRepository = inpatientBillingRepository;
    }

    public Page<AdminTransactionDto> getRecentTransactions(Pageable pageable) {
        return transactionRepository.findAllByOrderByTransactionDateDesc(pageable)
                .map(this::mapToTransactionDto);
    }

    public Page<AdminInvoiceDto> getInvoices(Specification<AdminInvoice> spec, Pageable pageable) {
        refreshOverdueInvoices();
        return invoiceRepository.findAll(spec, pageable).map(this::mapToInvoiceDto);
    }

    public AdminBillingDashboardDto getDashboardStats() {
        refreshOverdueInvoices();
        AdminBillingDashboardDto dto = new AdminBillingDashboardDto();

        LocalDateTime startOfDay = LocalDateTime.now().withHour(0).withMinute(0).withSecond(0).withNano(0);
        java.time.LocalDate todayDate = java.time.LocalDate.now();
        BigDecimal daily = BigDecimal.ZERO;

        dto.setInsuranceClaimsCount(invoiceRepository != null ? invoiceRepository.countInsuranceClaims() : 0);
        dto.setOutstandingInvoicesCount(invoiceRepository != null ? invoiceRepository.countOutstandingInvoices() : 0);

        LocalDateTime twoYearsAgo = startOfDay.minusMonths(24).withDayOfMonth(1);
        Map<String, BigDecimal> monthlyRevenue = new LinkedHashMap<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM yyyy");
        for (int i = 0; i < 24; i++) {
            LocalDateTime m = twoYearsAgo.plusMonths(i);
            monthlyRevenue.put(m.format(fmt), BigDecimal.ZERO);
        }

        BigDecimal totalRevenue = BigDecimal.ZERO;

        // Add Consultation Billing (Receptionist) - ONLY PAID
        if (consultationBillingRepository != null) {
            for (com.hms.Backend.receptionist.model.ConsultationBilling cb : consultationBillingRepository.findAll()) {
                boolean isPaid = "paid".equalsIgnoreCase(cb.getStatus()) || (!"-".equals(cb.getMethod()) && cb.getMethod() != null && !cb.getMethod().trim().isEmpty() && !"pending".equalsIgnoreCase(cb.getStatus()));
                if (isPaid && cb.getAmount() != null && cb.getAmount() > 0) {
                    BigDecimal amt = BigDecimal.valueOf(cb.getAmount());
                    totalRevenue = totalRevenue.add(amt);
                    if (cb.getDate() != null) {
                        if (cb.getDate().equals(todayDate)) daily = daily.add(amt);
                        String m = cb.getDate().format(fmt);
                        if (monthlyRevenue.containsKey(m)) monthlyRevenue.put(m, monthlyRevenue.get(m).add(amt));
                    }
                }
            }
        }

        // Add Inpatient Billing (Receptionist) - ONLY PAID
        if (inpatientBillingRepository != null) {
            for (com.hms.Backend.receptionist.model.InpatientBilling ib : inpatientBillingRepository.findAll()) {
                boolean isPaid = "paid".equalsIgnoreCase(ib.getStatus()) || (ib.getPaidDate() != null && !ib.getPaidDate().trim().isEmpty());
                if (isPaid && ib.getTotalAmount() != null && ib.getTotalAmount().compareTo(BigDecimal.ZERO) > 0) {
                    totalRevenue = totalRevenue.add(ib.getTotalAmount());
                    if (ib.getPaidDate() != null && ib.getPaidDate().contains(todayDate.toString())) {
                        daily = daily.add(ib.getTotalAmount());
                    }
                }
            }
        }

        // Add Lab Billing (Receptionist) - ONLY PAID
        if (labBillingRepository != null) {
            for (com.hms.Backend.receptionist.model.LabBilling lb : labBillingRepository.findAll()) {
                boolean isPaid = "paid".equalsIgnoreCase(lb.getStatus()) || (!"-".equals(lb.getMethod()) && lb.getMethod() != null && !lb.getMethod().trim().isEmpty() && !"pending".equalsIgnoreCase(lb.getStatus()));
                if (isPaid && lb.getAmount() != null && lb.getAmount() > 0) {
                    BigDecimal amt = BigDecimal.valueOf(lb.getAmount());
                    totalRevenue = totalRevenue.add(amt);
                    if (lb.getDate() != null) {
                        if (lb.getDate().equals(todayDate)) daily = daily.add(amt);
                        String m = lb.getDate().format(fmt);
                        if (monthlyRevenue.containsKey(m)) monthlyRevenue.put(m, monthlyRevenue.get(m).add(amt));
                    }
                }
            }
        }

        // Add Lab Test Payment (Receptionist) - ONLY PAID
        if (labTestPaymentRepository != null) {
            for (com.hms.Backend.receptionist.model.LabTestPayment ltp : labTestPaymentRepository.findAll()) {
                boolean isPaid = "paid".equalsIgnoreCase(ltp.getStatus()) || (!"-".equals(ltp.getMethod()) && ltp.getMethod() != null && !ltp.getMethod().trim().isEmpty() && !"pending".equalsIgnoreCase(ltp.getStatus()));
                if (isPaid && ltp.getAmount() != null && ltp.getAmount() > 0) {
                    BigDecimal amt = BigDecimal.valueOf(ltp.getAmount());
                    totalRevenue = totalRevenue.add(amt);
                    if (ltp.getDate() != null) {
                        if (ltp.getDate().equals(todayDate)) daily = daily.add(amt);
                        String m = ltp.getDate().format(fmt);
                        if (monthlyRevenue.containsKey(m)) monthlyRevenue.put(m, monthlyRevenue.get(m).add(amt));
                    }
                }
            }
        }

        // Add Nurse Service Payment (Receptionist) - ONLY PAID
        if (nurseServicePaymentRepository != null) {
            for (com.hms.Backend.receptionist.model.NurseServicePayment nsp : nurseServicePaymentRepository.findAll()) {
                boolean isPaid = "paid".equalsIgnoreCase(nsp.getStatus()) || (!"-".equals(nsp.getMethod()) && nsp.getMethod() != null && !nsp.getMethod().trim().isEmpty() && !"pending".equalsIgnoreCase(nsp.getStatus()));
                if (isPaid && nsp.getAmount() != null && nsp.getAmount() > 0) {
                    BigDecimal amt = BigDecimal.valueOf(nsp.getAmount());
                    totalRevenue = totalRevenue.add(amt);
                    if (nsp.getDate() != null) {
                        if (nsp.getDate().equals(todayDate)) daily = daily.add(amt);
                        String m = nsp.getDate().format(fmt);
                        if (monthlyRevenue.containsKey(m)) monthlyRevenue.put(m, monthlyRevenue.get(m).add(amt));
                    }
                }
            }
        }

        // Add Pharmacy today & monthly trends (Pharmacist) - ONLY DISPENSED/COMPLETED/PAID
        if (prescriptionRepository != null) {
            BigDecimal todayPharmacyRev = prescriptionRepository.sumTodayFinishedBilledAmount(startOfDay);
            if (todayPharmacyRev != null) daily = daily.add(todayPharmacyRev);

            for (com.hms.Backend.pharmacist.model.Prescription p : prescriptionRepository.findAll()) {
                String st = p.getStatus() != null ? p.getStatus().toUpperCase() : "";
                boolean isPaid = st.equals("DISPENSED") || st.equals("FINISHED") || st.equals("COMPLETED") || st.equals("PAID");
                if (isPaid && p.getBilledAmount() != null && p.getBilledAmount().compareTo(BigDecimal.ZERO) > 0 && (p.getDeleted() == null || !p.getDeleted())) {
                    totalRevenue = totalRevenue.add(p.getBilledAmount());
                    LocalDateTime pDate = p.getUpdatedAt() != null ? p.getUpdatedAt() : p.getSentToPharmacyAt();
                    if (pDate != null) {
                        String m = pDate.format(fmt);
                        if (monthlyRevenue.containsKey(m)) monthlyRevenue.put(m, monthlyRevenue.get(m).add(p.getBilledAmount()));
                    }
                }
            }
        }

        dto.setDailyCollections(daily.doubleValue());

        List<AdminBillingDashboardDto.RevenuePoint> trends = new ArrayList<>();
        for (Map.Entry<String, BigDecimal> entry : monthlyRevenue.entrySet()) {
            AdminBillingDashboardDto.RevenuePoint point = new AdminBillingDashboardDto.RevenuePoint();
            point.setMonth(entry.getKey());
            point.setRevenue(entry.getValue().doubleValue());
            trends.add(point);
        }

        dto.setRevenueTrends(trends);
        dto.setTotalProcessedMonthlyRevenue(totalRevenue.doubleValue());

        if (prescriptionRepository != null) {
            BigDecimal todayPharmacyRev = prescriptionRepository.sumTodayFinishedBilledAmount(startOfDay);
            if (todayPharmacyRev == null || todayPharmacyRev.compareTo(BigDecimal.ZERO) == 0) {
                todayPharmacyRev = prescriptionRepository.sumTodayPharmacyBilledAmount(startOfDay);
            }
            BigDecimal totalPharmacyRev = prescriptionRepository.sumFinishedBilledAmount();
            if (totalPharmacyRev == null || totalPharmacyRev.compareTo(BigDecimal.ZERO) == 0) {
                totalPharmacyRev = prescriptionRepository.sumTotalPharmacyBilledAmount();
            }

            dto.setPharmacyTodayRevenue(todayPharmacyRev != null ? todayPharmacyRev.doubleValue() : 0.0);
            dto.setPharmacyTotalRevenue(totalPharmacyRev != null ? totalPharmacyRev.doubleValue() : 0.0);
        } else {
            dto.setPharmacyTodayRevenue(0.0);
            dto.setPharmacyTotalRevenue(0.0);
        }

        // Outpatient Billing: Today's Consultation + Lab + Extra Services from Receptionist
        LocalDate today = LocalDate.now();
        Double consultSum = 0.0;
        if (consultationBillingRepository != null) {
            Double c = consultationBillingRepository.sumAmountByDate(today);
            if (c != null) consultSum = c;
        }

        Double labSum = 0.0;
        if (labBillingRepository != null) {
            Double l1 = labBillingRepository.sumAmountByDate(today);
            if (l1 != null) labSum += l1;
        }
        if (labTestPaymentRepository != null) {
            Double l2 = labTestPaymentRepository.sumAmountByDate(today);
            if (l2 != null) labSum += l2;
        }

        Double extraSum = 0.0;
        if (nurseServicePaymentRepository != null) {
            Double n1 = nurseServicePaymentRepository.sumAmountByDate(today);
            if (n1 != null) extraSum += n1;
        }

        Double outpatientTotal = consultSum + labSum + extraSum;
        dto.setOutpatientTotalBilling(outpatientTotal);
        dto.setOutpatientConsultationBilling(consultSum);
        dto.setOutpatientLabBilling(labSum);
        dto.setOutpatientExtraServicesBilling(extraSum);

        // Inpatient Collections (from Receptionist Inpatient Billing)
        Double inpatientTodaySum = 0.0;
        Double inpatientTotalSum = 0.0;
        if (inpatientBillingRepository != null) {
            List<com.hms.Backend.receptionist.model.InpatientBilling> inpatients = inpatientBillingRepository.findAllByOrderByIdDesc();
            String todayIso = today.toString(); // "2026-08-19"
            String todayFormatted = today.format(java.time.format.DateTimeFormatter.ofPattern("d MMM uuuu", java.util.Locale.ENGLISH));
            String todayFormattedPad = today.format(java.time.format.DateTimeFormatter.ofPattern("dd MMM uuuu", java.util.Locale.ENGLISH));

            for (com.hms.Backend.receptionist.model.InpatientBilling ib : inpatients) {
                if (ib == null) continue;
                String status = ib.getStatus() != null ? ib.getStatus().trim().toLowerCase() : "";
                if ("paid".equals(status) || "completed".equals(status)) {
                    double amt = ib.getTotalAmount() != null ? ib.getTotalAmount().doubleValue() : 0.0;
                    inpatientTotalSum += amt;

                    boolean isTodayRecord = false;
                    String paidDate = ib.getPaidDate();
                    if (paidDate != null) {
                        String p = paidDate.trim();
                        if (p.startsWith(todayIso) || p.contains(todayFormatted) || p.contains(todayFormattedPad)) {
                            isTodayRecord = true;
                        }
                    }
                    if (!isTodayRecord && ib.getDischargeDate() != null) {
                        String d = ib.getDischargeDate().trim();
                        if (d.startsWith(todayIso) || d.contains(todayFormatted) || d.contains(todayFormattedPad)) {
                            isTodayRecord = true;
                        }
                    }
                    if (!isTodayRecord && ib.getUpdatedAt() != null) {
                        if (ib.getUpdatedAt().toLocalDate().equals(today)) {
                            isTodayRecord = true;
                        }
                    }
                    if (!isTodayRecord && ib.getCreatedAt() != null) {
                        if (ib.getCreatedAt().toLocalDate().equals(today)) {
                            isTodayRecord = true;
                        }
                    }

                    if (isTodayRecord) {
                        inpatientTodaySum += amt;
                    }
                }
            }
        }

        dto.setInpatientTotalBilling(inpatientTotalSum);
        dto.setInpatientTodayBilling(inpatientTodaySum > 0 ? inpatientTodaySum : inpatientTotalSum);

        return dto;
    }

    public AdminInvoiceDto getInvoice(Long id) {
        return invoiceRepository.findById(id).map(this::mapToInvoiceDto).orElse(null);
    }

    @Transactional
    public AdminInvoiceDto createInvoice(CreateInvoiceRequestDto req) {
        AdminInvoice invoice = new AdminInvoice();
        invoice.setInvoiceNumber("INV-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        invoice.setPatientName(req.getPatientName());
        invoice.setPatientId(req.getPatientId());
        invoice.setDueDate(req.getDueDate());
        
        if (req.getInsuranceProvider() != null) invoice.setInsuranceProvider(req.getInsuranceProvider());
        if (req.getPolicyNumber() != null) invoice.setPolicyNumber(req.getPolicyNumber());
        if (req.getInsuranceEligibleStatus() != null) invoice.setInsuranceEligibleStatus(req.getInsuranceEligibleStatus());
        
        if (req.getDiscountPercentage() != null) invoice.setDiscountPercentage(req.getDiscountPercentage());
        if (req.getDiscountFixed() != null) invoice.setDiscountFixed(req.getDiscountFixed());
        if (req.getPromotionalOffer() != null) invoice.setPromotionalOffer(req.getPromotionalOffer());
        if (req.getWaiverAmount() != null) invoice.setWaiverAmount(req.getWaiverAmount());
        if (req.getWaiverReason() != null) invoice.setWaiverReason(req.getWaiverReason());
        
        BigDecimal subtotal = BigDecimal.ZERO;
        for (AdminInvoiceItemDto itemDto : req.getItems()) {
            AdminInvoiceItem item = new AdminInvoiceItem();
            item.setInvoice(invoice);
            item.setItemName(itemDto.getItemName());
            item.setServiceType(itemDto.getServiceType());
            item.setDescription(itemDto.getDescription());
            item.setQuantity(itemDto.getQuantity());
            item.setUnitPrice(itemDto.getUnitPrice());
            item.setServiceReferenceId(itemDto.getServiceReferenceId());
            BigDecimal lineTotal = itemDto.getUnitPrice().multiply(BigDecimal.valueOf(itemDto.getQuantity()));
            item.setTotalPrice(lineTotal);
            invoice.getItems().add(item);
            subtotal = subtotal.add(lineTotal);
        }
        
        invoice.setSubtotalAmount(subtotal);
        invoice.setTotalAmount(subtotal.add(invoice.getTaxAmount())); // assuming tax = 0 for now
        
        recalculateInvoice(invoice);
        
        invoice.setStatus("Pending");
        invoice = invoiceRepository.save(invoice);
        
        return mapToInvoiceDto(invoice);
    }

    @Transactional
    public AdminInvoiceDto updateBillingDetails(Long invoiceId, BillingRequestDto req) {
        AdminInvoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found"));

        if (!"Draft".equals(invoice.getStatus()) && !"Pending".equals(invoice.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot edit a locked, paid, or cancelled invoice.");
        }

        if (req.getInsuranceProvider() != null) invoice.setInsuranceProvider(req.getInsuranceProvider());
        if (req.getPolicyNumber() != null) invoice.setPolicyNumber(req.getPolicyNumber());
        if (req.getInsuranceEligibleStatus() != null) invoice.setInsuranceEligibleStatus(req.getInsuranceEligibleStatus());
        
        if (req.getDiscountPercentage() != null) invoice.setDiscountPercentage(req.getDiscountPercentage());
        if (req.getDiscountFixed() != null) invoice.setDiscountFixed(req.getDiscountFixed());
        if (req.getPromotionalOffer() != null) invoice.setPromotionalOffer(req.getPromotionalOffer());
        
        if (req.getWaiverAmount() != null) invoice.setWaiverAmount(req.getWaiverAmount());
        if (req.getWaiverReason() != null) invoice.setWaiverReason(req.getWaiverReason());

        recalculateInvoice(invoice);

        invoice = invoiceRepository.save(invoice);
        return mapToInvoiceDto(invoice);
    }

    private void recalculateInvoice(AdminInvoice invoice) {
        BigDecimal total = invoice.getTotalAmount() != null ? invoice.getTotalAmount() : BigDecimal.ZERO;
        
        BigDecimal discountAmt = BigDecimal.ZERO;
        if (invoice.getDiscountPercentage() != null && invoice.getDiscountPercentage().compareTo(BigDecimal.ZERO) > 0) {
            discountAmt = discountAmt.add(total.multiply(invoice.getDiscountPercentage()).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP));
        }
        if (invoice.getDiscountFixed() != null && invoice.getDiscountFixed().compareTo(BigDecimal.ZERO) > 0) {
            discountAmt = discountAmt.add(invoice.getDiscountFixed());
        }
        invoice.setDiscountAmount(discountAmt);
        
        BigDecimal waiver = invoice.getWaiverAmount() != null ? invoice.getWaiverAmount() : BigDecimal.ZERO;
        
        BigDecimal net = total.subtract(discountAmt).subtract(waiver);
        if (net.compareTo(BigDecimal.ZERO) < 0) net = BigDecimal.ZERO;
        
        invoice.setNetAmount(net);

        // Split billing if Eligible
        if ("Eligible".equals(invoice.getInsuranceEligibleStatus())) {
            BigDecimal coverage = invoice.getInsuranceCoveragePercentage() != null && invoice.getInsuranceCoveragePercentage().compareTo(BigDecimal.ZERO) > 0 
                ? invoice.getInsuranceCoveragePercentage() : BigDecimal.valueOf(80); // Default 80% coverage
            
            BigDecimal covered = net.multiply(coverage).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            invoice.setInsuranceCoveredAmount(covered);
            invoice.setPatientPayableAmount(net.subtract(covered));
        } else {
            invoice.setInsuranceCoveredAmount(BigDecimal.ZERO);
            invoice.setPatientPayableAmount(net);
        }
        
        updateBalanceDue(invoice);
    }
    
    private void updateBalanceDue(AdminInvoice invoice) {
        BigDecimal paid = invoice.getAmountPaid() != null ? invoice.getAmountPaid() : BigDecimal.ZERO;
        BigDecimal refunded = invoice.getAmountRefunded() != null ? invoice.getAmountRefunded() : BigDecimal.ZERO;
        BigDecimal netPaid = paid.subtract(refunded);
        
        BigDecimal balance = invoice.getNetAmount().subtract(netPaid);
        if (balance.compareTo(BigDecimal.ZERO) < 0) balance = BigDecimal.ZERO;
        invoice.setBalanceDue(balance);
    }

    @Transactional
    public AdminInvoiceDto lockInvoice(Long invoiceId) {
        AdminInvoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found"));

        if (!"Draft".equals(invoice.getStatus()) && !"Pending".equals(invoice.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Invoice cannot be locked in its current state.");
        }

        recalculateInvoice(invoice);
        
        invoice.setStatus("Locked");
        invoice.setLockedAt(LocalDateTime.now());
        invoice = invoiceRepository.save(invoice);
        
        createNotification("Invoice Locked", "Invoice " + invoice.getInvoiceNumber() + " has been finalized and locked.");
        
        return mapToInvoiceDto(invoice);
    }

    @Transactional
    public AdminTransactionDto processPayment(Long invoiceId, TransactionRequestDto req) {
        AdminInvoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found"));

        if ("Paid".equals(invoice.getStatus()) || "Cancelled".equals(invoice.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot process payment. Invoice is " + invoice.getStatus());
        }
        
        if (req.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment amount must be greater than zero.");
        }
        
        if (req.getAmount().compareTo(invoice.getBalanceDue()) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment amount exceeds balance due.");
        }

        AdminTransaction t = new AdminTransaction();
        t.setTransactionId("TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        t.setReceiptNumber("REC-" + System.currentTimeMillis());
        t.setInvoice(invoice);
        t.setPaymentName(req.getPaymentName());
        t.setServiceDescription(req.getServiceDescription());
        t.setAmount(req.getAmount());
        t.setMethod(req.getMethod());
        t.setType("PAYMENT");
        t.setStatus("Completed");

        t = transactionRepository.save(t);

        invoice.setAmountPaid(invoice.getAmountPaid().add(req.getAmount()));
        updateBalanceDue(invoice);

        if (invoice.getBalanceDue().compareTo(BigDecimal.ZERO) <= 0) {
            invoice.setStatus("Paid");
            invoice.setPaidAt(LocalDateTime.now());
        } else {
            invoice.setStatus("Partially Paid");
        }
        
        invoiceRepository.save(invoice);
        
        createNotification("Payment Confirmation", "Payment of $" + req.getAmount() + " received for invoice " + invoice.getInvoiceNumber());

        return mapToTransactionDto(t);
    }

    @Transactional
    public AdminTransactionDto processRefund(Long invoiceId, TransactionRequestDto req, String reason) {
        AdminInvoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found"));

        if (req.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Refund amount must be greater than zero.");
        }
        
        BigDecimal refundable = invoice.getAmountPaid().subtract(invoice.getAmountRefunded());
        if (req.getAmount().compareTo(refundable) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Refund amount exceeds refundable balance.");
        }

        AdminTransaction t = new AdminTransaction();
        t.setTransactionId("REF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        t.setReceiptNumber("R-REC-" + System.currentTimeMillis());
        t.setInvoice(invoice);
        t.setPaymentName(req.getPaymentName());
        t.setServiceDescription(req.getServiceDescription());
        t.setAmount(req.getAmount());
        t.setMethod(req.getMethod());
        t.setType("REFUND");
        t.setRefundReason(reason);
        t.setStatus("Completed");

        t = transactionRepository.save(t);

        invoice.setAmountRefunded(invoice.getAmountRefunded().add(req.getAmount()));
        updateBalanceDue(invoice);
        
        if (invoice.getNetAmount().compareTo(BigDecimal.ZERO) == 0 && invoice.getBalanceDue().compareTo(BigDecimal.ZERO) == 0) {
            invoice.setStatus("Refunded");
        } else if (invoice.getBalanceDue().compareTo(BigDecimal.ZERO) > 0 && "Paid".equals(invoice.getStatus())) {
            invoice.setStatus("Partially Paid"); // Reactivate if partially refunded
        }

        invoiceRepository.save(invoice);
        
        createNotification("Refund Processed", "Refund of $" + req.getAmount() + " processed for invoice " + invoice.getInvoiceNumber());

        return mapToTransactionDto(t);
    }

    public AdminReceiptDto getReceiptForTransaction(String transactionId) {
        AdminTransaction tx = transactionRepository.findAll().stream()
                .filter(t -> t.getTransactionId().equals(transactionId)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found"));
                
        return mapToReceiptDto(tx);
    }
    
    @Transactional
    public void refreshOverdueInvoices() {
        List<AdminInvoice> newlyOverdue = invoiceRepository.findNewlyOverdueInvoices();
        if (!newlyOverdue.isEmpty()) {
            for (AdminInvoice inv : newlyOverdue) {
                inv.setStatus("Overdue");
                createNotification("Invoice Overdue", "Invoice " + inv.getInvoiceNumber() + " is now overdue.");
            }
            invoiceRepository.saveAll(newlyOverdue);
        }
    }

    private void createNotification(String title, String message) {
        AdminNotification notif = new AdminNotification();
        notif.setTitle(title);
        notif.setMessage(message);
        notif.setType("BILLING");
        notif.setRead(false);
        notificationRepository.save(notif);
    }

    private AdminInvoiceDto mapToInvoiceDto(AdminInvoice inv) {
        AdminInvoiceDto dto = new AdminInvoiceDto();
        dto.setId(inv.getId());
        dto.setInvoiceNumber(inv.getInvoiceNumber());
        dto.setPatientName(inv.getPatientName());
        dto.setPatientId(inv.getPatientId());
        
        dto.setSubtotalAmount(val(inv.getSubtotalAmount()));
        dto.setTaxAmount(val(inv.getTaxAmount()));
        dto.setTotalAmount(val(inv.getTotalAmount()));
        dto.setDiscountPercentage(val(inv.getDiscountPercentage()));
        dto.setDiscountFixed(val(inv.getDiscountFixed()));
        dto.setDiscountAmount(val(inv.getDiscountAmount()));
        dto.setPromotionalOffer(inv.getPromotionalOffer());
        dto.setWaiverAmount(val(inv.getWaiverAmount()));
        dto.setWaiverReason(inv.getWaiverReason());
        
        dto.setInsuranceProvider(inv.getInsuranceProvider());
        dto.setPolicyNumber(inv.getPolicyNumber());
        dto.setInsuranceEligibleStatus(inv.getInsuranceEligibleStatus());
        dto.setInsuranceCoveragePercentage(val(inv.getInsuranceCoveragePercentage()));
        dto.setInsuranceCoveredAmount(val(inv.getInsuranceCoveredAmount()));
        dto.setPatientPayableAmount(val(inv.getPatientPayableAmount()));
        
        dto.setNetAmount(val(inv.getNetAmount()));
        dto.setAmountPaid(val(inv.getAmountPaid()));
        dto.setAmountRefunded(val(inv.getAmountRefunded()));
        dto.setBalanceDue(val(inv.getBalanceDue()));
        
        dto.setStatus(inv.getStatus());
        dto.setDueDate(inv.getDueDate());
        
        if (inv.getDueDate() != null && "Overdue".equals(inv.getStatus())) {
            dto.setOverdueDays((int) ChronoUnit.DAYS.between(inv.getDueDate(), LocalDateTime.now()));
        } else {
            dto.setOverdueDays(0);
        }
        
        dto.setLockedAt(inv.getLockedAt());
        dto.setPaidAt(inv.getPaidAt());
        dto.setCancelledAt(inv.getCancelledAt());
        dto.setCreatedAt(inv.getCreatedAt());
        dto.setUpdatedAt(inv.getUpdatedAt());
        
        if (inv.getItems() != null) {
            dto.setItems(inv.getItems().stream().map(this::mapToItemDto).collect(Collectors.toList()));
        } else {
            dto.setItems(new ArrayList<>());
        }
        
        return dto;
    }
    
    private AdminInvoiceItemDto mapToItemDto(AdminInvoiceItem item) {
        AdminInvoiceItemDto dto = new AdminInvoiceItemDto();
        dto.setId(item.getId());
        dto.setItemName(item.getItemName());
        dto.setServiceType(item.getServiceType());
        dto.setDescription(item.getDescription());
        dto.setQuantity(item.getQuantity());
        dto.setUnitPrice(item.getUnitPrice());
        dto.setTotalPrice(item.getTotalPrice());
        dto.setServiceReferenceId(item.getServiceReferenceId());
        return dto;
    }

    private AdminTransactionDto mapToTransactionDto(AdminTransaction tx) {
        AdminTransactionDto dto = new AdminTransactionDto();
        dto.setId(tx.getId());
        dto.setTransactionId(tx.getTransactionId());
        dto.setInvoiceId(tx.getInvoice().getId());
        dto.setPaymentName(tx.getPaymentName());
        dto.setServiceDescription(tx.getServiceDescription());
        dto.setAmount(val(tx.getAmount()));
        dto.setMethod(tx.getMethod());
        dto.setType(tx.getType());
        dto.setRefundReason(tx.getRefundReason());
        dto.setStatus(tx.getStatus());
        dto.setTransactionDate(tx.getTransactionDate());
        return dto;
    }
    
    private AdminReceiptDto mapToReceiptDto(AdminTransaction tx) {
        AdminReceiptDto dto = new AdminReceiptDto();
        dto.setReceiptNumber(tx.getReceiptNumber());
        dto.setInvoiceNumber(tx.getInvoice().getInvoiceNumber());
        dto.setPatientName(tx.getInvoice().getPatientName());
        dto.setPatientId(tx.getInvoice().getPatientId());
        dto.setServiceDescription(tx.getServiceDescription());
        dto.setAmount(val(tx.getAmount()));
        dto.setPaymentMethod(tx.getMethod());
        dto.setTransactionType(tx.getType());
        dto.setStatus(tx.getStatus());
        dto.setRefundReason(tx.getRefundReason());
        dto.setRemainingBalance(val(tx.getInvoice().getBalanceDue()));
        dto.setTransactionDate(tx.getTransactionDate());
        return dto;
    }
    
    private Double val(BigDecimal dec) {
        return dec != null ? dec.doubleValue() : 0.0;
    }
}
