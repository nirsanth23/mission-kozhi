package com.hms.Backend.pharmacist.controller;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import com.hms.Backend.pharmacist.model.Supplier;
import com.hms.Backend.pharmacist.model.SupplierRequest;
import com.hms.Backend.pharmacist.repository.SupplierRepository;
import com.hms.Backend.pharmacist.repository.SupplierRequestRepository;

@RestController
@RequestMapping("/api/supplier-requests")
public class SupplierRequestController {

    @Autowired
    private SupplierRequestRepository requestRepository;

    @Autowired
    private SupplierRepository supplierRepository;

    @Autowired
    private AdminNotificationRepository adminNotificationRepository;

    @GetMapping
    public List<SupplierRequest> getAllRequests() {
        return requestRepository.findAll();
    }

    @PostMapping
    public SupplierRequest createRequest(@RequestBody SupplierRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Supplier name is required");
        }
        if (request.getContactPerson() == null || request.getContactPerson().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Contact person name is required");
        }
        if (request.getPhone() == null || request.getPhone().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Phone number is required");
        }
        request.setStatus("PENDING");
        SupplierRequest saved = requestRepository.save(request);

        // Send a notification to Admin
        try {
            AdminNotification notification = new AdminNotification();
            notification.setTitle("New Supplier Approval Request");
            notification.setMessage("Pharmacist has requested approval for new supplier: " + saved.getName());
            notification.setType("SUPPLIER_REQUEST");
            notification.setRead(false);
            notification.setCreatedAt(java.time.LocalDateTime.now());
            adminNotificationRepository.save(notification);
        } catch (Exception e) {
            e.printStackTrace();
        }

        return saved;
    }

    @PostMapping("/{id}/approve")
    public Supplier approveRequest(@PathVariable Long id) {
        SupplierRequest req = requestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found"));
        
        Supplier supplier = new Supplier();
        supplier.setName(req.getName());
        supplier.setContactPerson(req.getContactPerson());
        supplier.setEmail(req.getEmail());
        supplier.setPhone(req.getPhone());
        supplier.setAddress(req.getAddress());
        supplier.setCategory(req.getCategory());
        supplier.setStatus("Active"); // Match "Active" status in pharmacist UI
        supplier.setNotes(req.getNotes());
        
        Supplier saved = supplierRepository.save(supplier);
        requestRepository.delete(req);
        return saved;
    }

    @PostMapping("/{id}/reject")
    public void rejectRequest(@PathVariable Long id) {
        SupplierRequest req = requestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found"));
        requestRepository.delete(req);
    }
}
