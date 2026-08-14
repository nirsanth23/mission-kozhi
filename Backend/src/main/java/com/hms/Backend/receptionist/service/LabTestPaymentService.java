package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.LabTestPayment;
import com.hms.Backend.receptionist.repository.LabTestPaymentRepository;
import com.hms.Backend.doctor.repository.DoctorLabRequestRepository;
import com.hms.Backend.doctor.model.DoctorLabRequest;
import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class LabTestPaymentService {

    @Autowired
    private LabTestPaymentRepository repository;

    @Autowired
    private DoctorLabRequestRepository requestRepository;

    public List<LabTestPayment> getAllPayments() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    public LabTestPayment getPaymentById(Long id) {
        return repository.findById(id).orElse(null);
    }

    public LabTestPayment createPayment(LabTestPayment payment) {
        String lastInvoiceId = "INL0";
        Optional<LabTestPayment> lastPayment = repository.findTopByOrderByIdDesc();
        if (lastPayment.isPresent() && lastPayment.get().getInvoiceId() != null) {
            lastInvoiceId = lastPayment.get().getInvoiceId();
        }
        
        try {
            int num = Integer.parseInt(lastInvoiceId.substring(3));
            payment.setInvoiceId("INL" + (num + 1));
        } catch (Exception e) {
            payment.setInvoiceId("INL1");
        }

        return repository.save(payment);
    }

    public LabTestPayment updatePayment(Long id, LabTestPayment paymentDetails) {
        LabTestPayment payment = repository.findById(id).orElseThrow(() -> new RuntimeException("Payment not found"));
        payment.setPatientName(paymentDetails.getPatientName());
        payment.setDoctorName(paymentDetails.getDoctorName());
        payment.setTestName(paymentDetails.getTestName());
        payment.setDate(paymentDetails.getDate());
        payment.setAmount(paymentDetails.getAmount());
        payment.setMethod(paymentDetails.getMethod());
        payment.setStatus(paymentDetails.getStatus());

        if ("Paid".equalsIgnoreCase(paymentDetails.getStatus()) && payment.getRequestId() != null) {
            DoctorLabRequest request = requestRepository.findById(payment.getRequestId()).orElse(null);
            if (request != null) {
                request.setStatus("SENT_TO_LAB");
                if (request.getItems() != null) {
                    for (DoctorLabRequestItem item : request.getItems()) {
                        item.setStatus("SENT_TO_LAB");
                    }
                }
                requestRepository.save(request);
            }
        }

        return repository.save(payment);
    }

    public void deletePayment(Long id) {
        repository.deleteById(id);
    }
}
