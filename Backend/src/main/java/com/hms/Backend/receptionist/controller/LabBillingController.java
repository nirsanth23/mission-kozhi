package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.LabBilling;
import com.hms.Backend.receptionist.service.LabBillingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/receptionist/lab-billing")
public class LabBillingController {

    @Autowired
    private LabBillingService service;

    @GetMapping
    public ResponseEntity<List<LabBilling>> getTransactions() {
        return ResponseEntity.ok(service.getAllTransactions());
    }

    @PostMapping
    public ResponseEntity<LabBilling> processPayment(@RequestBody LabBilling billing) {
        try {
            LabBilling saved = service.processPayment(billing);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<LabBilling> updateBilling(@PathVariable Long id, @RequestBody LabBilling billing) {
        try {
            LabBilling updated = service.updateBilling(id, billing);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBilling(@PathVariable Long id) {
        try {
            service.deleteBilling(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}
