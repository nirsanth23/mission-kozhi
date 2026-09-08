package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.ConsultationBilling;
import com.hms.Backend.receptionist.repository.ConsultationBillingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import com.hms.Backend.receptionist.model.PatientAppointment;
import java.util.stream.Collectors;

@Service
public class ConsultationBillingService {

    @Autowired
    private ConsultationBillingRepository repository;

    @Autowired
    private PatientAppointmentRepository appointmentRepository;

    @Transactional
    public List<ConsultationBilling> getAllTransactions() {
        List<ConsultationBilling> list = repository.findAllByOrderByIdDesc();
        for (ConsultationBilling b : list) {
            if (b.getAppointmentId() != null && !b.getAppointmentId().isBlank()) {
                Optional<PatientAppointment> apptOpt = appointmentRepository.findById(b.getAppointmentId());
                if (apptOpt.isPresent()) {
                    PatientAppointment appt = apptOpt.get();
                    String apptStatus = appt.getStatus() != null ? appt.getStatus().trim() : "";
                    if (("Cancelled".equalsIgnoreCase(apptStatus) || "Canceled".equalsIgnoreCase(apptStatus)) 
                            && !"Paid".equalsIgnoreCase(b.getStatus()) && !"Completed".equalsIgnoreCase(b.getStatus())) {
                        if (!"Cancelled".equalsIgnoreCase(b.getStatus())) {
                            b.setStatus("Cancelled");
                            repository.save(b);
                        }
                    }
                }
            }
        }
        return list;
    }

    private synchronized String generateNextInvoiceId() {
        List<ConsultationBilling> list = repository.findAll();
        int maxNo = 0;
        for (ConsultationBilling b : list) {
            if (b.getInvoiceId() != null) {
                String digitsOnly = b.getInvoiceId().replaceAll("[^0-9]", "");
                if (!digitsOnly.isEmpty()) {
                    try {
                        int num = Integer.parseInt(digitsOnly);
                        if (num < 100000 && num > maxNo) {
                            maxNo = num;
                        }
                    } catch (NumberFormatException ignored) {}
                }
            }
        }
        return "INV" + (maxNo + 1);
    }

    @Transactional
    public synchronized ConsultationBilling processPayment(ConsultationBilling billing) {
        if (billing.getInvoiceId() == null || billing.getInvoiceId().isEmpty() || billing.getInvoiceId().startsWith("INV-")) {
            billing.setInvoiceId(generateNextInvoiceId());
        }
        if (billing.getDate() == null) {
            billing.setDate(java.time.LocalDate.now());
        }
        return repository.save(billing);
    }

    @Transactional
    public ConsultationBilling updateBilling(Long id, ConsultationBilling updated) {
        ConsultationBilling existing = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Transaction not found with id: " + id));
        existing.setPatientName(updated.getPatientName());
        existing.setDoctorName(updated.getDoctorName());
        existing.setAmount(updated.getAmount());
        existing.setMethod(updated.getMethod());
        existing.setStatus(updated.getStatus());
        if (updated.getDate() != null) {
            existing.setDate(updated.getDate());
        }
        return repository.save(existing);
    }

    @Transactional
    public void deleteBilling(Long id) {
        if (!repository.existsById(id)) {
            throw new RuntimeException("Transaction not found with id: " + id);
        }
        repository.deleteById(id);
    }
}
