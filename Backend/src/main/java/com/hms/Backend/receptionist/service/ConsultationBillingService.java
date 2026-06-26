package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.ConsultationBilling;
import com.hms.Backend.receptionist.repository.ConsultationBillingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import com.hms.Backend.receptionist.model.PatientAppointment;
import java.util.stream.Collectors;

@Service
public class ConsultationBillingService {

    @Autowired
    private ConsultationBillingRepository repository;

    @Autowired
    private PatientAppointmentRepository appointmentRepository;

    public List<ConsultationBilling> getAllTransactions() {
        List<ConsultationBilling> allBillings = repository.findAllByOrderByIdDesc();
        List<PatientAppointment> allAppointments = appointmentRepository.findAll();
        
        return allBillings.stream().filter(billing -> {
            if (billing.getAppointmentId() != null) {
                return allAppointments.stream().anyMatch(a -> a.getAppointmentId() != null && a.getAppointmentId().equals(billing.getAppointmentId()));
            } else {
                return allAppointments.stream().anyMatch(a -> a.getPatientName() != null && a.getPatientName().equalsIgnoreCase(billing.getPatientName()));
            }
        }).collect(Collectors.toList());
    }

    @Transactional
    public ConsultationBilling processPayment(ConsultationBilling billing) {
        if (billing.getTransactionId() == null || billing.getTransactionId().isEmpty()) {
            int randomNum = (int) (Math.random() * 900000) + 100000;
            billing.setTransactionId("#TXN-" + randomNum);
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
