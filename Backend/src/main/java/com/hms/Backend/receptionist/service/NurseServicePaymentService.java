package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.NurseServicePayment;
import com.hms.Backend.receptionist.repository.NurseServicePaymentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class NurseServicePaymentService {

    @Autowired
    private NurseServicePaymentRepository repository;

    public List<NurseServicePayment> getAllPayments() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    public NurseServicePayment getPaymentById(Long id) {
        return repository.findById(id).orElse(null);
    }

    public NurseServicePayment createPayment(NurseServicePayment payment) {
        if (payment.getInvoiceId() == null || payment.getInvoiceId().trim().isEmpty()) {
            List<NurseServicePayment> all = repository.findAll();
            int maxNum = 0;
            for (NurseServicePayment p : all) {
                if (p.getInvoiceId() != null && p.getInvoiceId().startsWith("INN")) {
                    try {
                        int val = Integer.parseInt(p.getInvoiceId().substring(3));
                        if (val > maxNum) {
                            maxNum = val;
                        }
                    } catch (Exception ignored) {}
                }
            }
            payment.setInvoiceId("INN" + (maxNum + 1));
        }

        if (payment.getMethod() == null || payment.getMethod().trim().isEmpty()) {
            payment.setMethod("-");
        }

        if (payment.getStatus() == null || payment.getStatus().trim().isEmpty()) {
            payment.setStatus("Pending");
        }

        if (payment.getDate() == null) {
            payment.setDate(LocalDate.now());
        }

        return repository.save(payment);
    }

    public NurseServicePayment updatePayment(Long id, NurseServicePayment paymentDetails) {
        NurseServicePayment payment = repository.findById(id).orElseThrow(() -> new RuntimeException("Payment not found"));
        if (paymentDetails.getPatientName() != null) payment.setPatientName(paymentDetails.getPatientName());
        if (paymentDetails.getPatientCode() != null) payment.setPatientCode(paymentDetails.getPatientCode());
        if (paymentDetails.getNurseName() != null) payment.setNurseName(paymentDetails.getNurseName());
        if (paymentDetails.getServiceType() != null) payment.setServiceType(paymentDetails.getServiceType());
        if (paymentDetails.getDate() != null) payment.setDate(paymentDetails.getDate());
        if (paymentDetails.getAmount() != null) payment.setAmount(paymentDetails.getAmount());
        if (paymentDetails.getMethod() != null) payment.setMethod(paymentDetails.getMethod());
        if (paymentDetails.getStatus() != null) payment.setStatus(paymentDetails.getStatus());
        return repository.save(payment);
    }

    public void deletePayment(Long id) {
        repository.deleteById(id);
    }
}
