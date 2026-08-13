package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.NurseServicePayment;
import com.hms.Backend.receptionist.repository.NurseServicePaymentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class NurseServicePaymentService {

    @Autowired
    private NurseServicePaymentRepository repository;

    public List<NurseServicePayment> getAllPayments() {
        return repository.findAll();
    }

    public NurseServicePayment getPaymentById(Long id) {
        return repository.findById(id).orElse(null);
    }

    public NurseServicePayment createPayment(NurseServicePayment payment) {
        String lastInvoiceId = "INN0";
        Optional<NurseServicePayment> lastPayment = repository.findTopByOrderByIdDesc();
        if (lastPayment.isPresent() && lastPayment.get().getInvoiceId() != null) {
            lastInvoiceId = lastPayment.get().getInvoiceId();
        }
        
        try {
            int num = Integer.parseInt(lastInvoiceId.substring(3));
            payment.setInvoiceId("INN" + (num + 1));
        } catch (Exception e) {
            payment.setInvoiceId("INN1");
        }

        return repository.save(payment);
    }

    public NurseServicePayment updatePayment(Long id, NurseServicePayment paymentDetails) {
        NurseServicePayment payment = repository.findById(id).orElseThrow(() -> new RuntimeException("Payment not found"));
        payment.setPatientName(paymentDetails.getPatientName());
        payment.setNurseName(paymentDetails.getNurseName());
        payment.setServiceType(paymentDetails.getServiceType());
        payment.setDate(paymentDetails.getDate());
        payment.setAmount(paymentDetails.getAmount());
        payment.setMethod(paymentDetails.getMethod());
        payment.setStatus(paymentDetails.getStatus());
        return repository.save(payment);
    }

    public void deletePayment(Long id) {
        repository.deleteById(id);
    }
}
