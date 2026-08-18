package com.hms.Backend.pharmacist.service;

import java.time.LocalDateTime;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.repository.DisposalRecordRepository;
import com.hms.Backend.pharmacist.model.Supplier;
import com.hms.Backend.pharmacist.repository.SupplierRepository;

@Service
@Transactional
public class SupplierService {

    @Autowired
    private SupplierRepository supplierRepository;

    @Autowired(required = false)
    private DisposalRecordRepository disposalRecordRepository;

    public List<Supplier> getAllSuppliers() {
        return supplierRepository.findAll().stream()
                .filter(s -> s.getDeleted() == null || !s.getDeleted())
                .toList();
    }

    public List<Supplier> getActiveSuppliers() {
        return supplierRepository.findAll().stream()
                .filter(s -> (s.getDeleted() == null || !s.getDeleted()) && "active".equalsIgnoreCase(s.getStatus()))
                .toList();
    }

    public Supplier getSupplierById(Long id) {
        return supplierRepository.findById(id)
                .filter(s -> s.getDeleted() == null || !s.getDeleted())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Supplier not found"));
    }

    public Supplier createSupplier(Supplier supplier) {
        if (supplier.getName() == null || supplier.getName().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Supplier name is required");
        }
        supplier.setDeleted(false);
        return supplierRepository.save(supplier);
    }

    public Supplier updateSupplier(Long id, Supplier updated) {
        Supplier existing = getSupplierById(id);
        existing.setName(updated.getName());
        existing.setContactPerson(updated.getContactPerson());
        existing.setEmail(updated.getEmail());
        existing.setPhone(updated.getPhone());
        existing.setAddress(updated.getAddress());
        existing.setCategory(updated.getCategory());
        existing.setStatus(updated.getStatus());
        existing.setNotes(updated.getNotes());
        return supplierRepository.save(existing);
    }

    public void deleteSupplier(Long id) {
        deleteSupplier(id, null);
    }

    public void deleteSupplier(Long id, String reason) {
        Supplier existing = supplierRepository.findById(id)
                .filter(s -> s.getDeleted() == null || !s.getDeleted())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Supplier not found"));

        existing.setDeleted(true);
        supplierRepository.save(existing);

        if (disposalRecordRepository != null) {
            try {
                DisposalRecord record = new DisposalRecord();
                record.setRecordType("SUPPLIER");
                record.setOriginalId(existing.getId());
                record.setReferenceCode(existing.getCategory() != null ? existing.getCategory() : "SUPPLIER");
                record.setItemName(existing.getName());
                record.setReason(reason != null && !reason.trim().isEmpty() ? reason : "Deleted");
                record.setDetails("Contact: " + existing.getContactPerson() + ", Email: " + existing.getEmail() + ", Phone: " + existing.getPhone());
                record.setDisposedAt(LocalDateTime.now());
                record.setDisposedBy(getCurrentUsername());
                disposalRecordRepository.save(record);
            } catch (Exception ignored) {}
        }
    }

    private String getCurrentUsername() {
        try {
            var auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null) {
                return auth.getName();
            }
        } catch (Exception e) {
            // Ignored
        }
        return "Pharmacist";
    }
}
