package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.LabBilling;
import com.hms.Backend.receptionist.repository.LabBillingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class LabBillingService {

    @Autowired
    private LabBillingRepository repository;

    public List<LabBilling> getAllTransactions() {
        return repository.findAllByOrderByIdDesc();
    }

    @Transactional
    public LabBilling processPayment(LabBilling billing) {
        return repository.save(billing);
    }

    @Transactional
    public LabBilling updateBilling(Long id, LabBilling updated) {
        LabBilling existing = repository.findById(id)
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
