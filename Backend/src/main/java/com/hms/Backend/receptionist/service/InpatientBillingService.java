package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.InpatientBilling;
import com.hms.Backend.receptionist.repository.InpatientBillingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class InpatientBillingService {

    @Autowired
    private InpatientBillingRepository repository;

    public List<InpatientBilling> getAllTransactions() {
        return repository.findAllByOrderByIdDesc();
    }

    @Transactional
    public InpatientBilling processPayment(InpatientBilling billing) {
        return repository.save(billing);
    }

    @Transactional
    public InpatientBilling updateBilling(Long id, InpatientBilling updated) {
        InpatientBilling existing = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Transaction not found with id: " + id));
        // Columns to be added later as per user instruction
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
