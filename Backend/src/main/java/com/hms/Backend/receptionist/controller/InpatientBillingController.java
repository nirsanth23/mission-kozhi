package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.InpatientBilling;
import com.hms.Backend.receptionist.service.InpatientBillingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/receptionist/inpatient-billing")
public class InpatientBillingController {

    @Autowired
    private InpatientBillingService service;

    @GetMapping
    public ResponseEntity<List<InpatientBilling>> getTransactions() {
        return ResponseEntity.ok(service.getAllTransactions());
    }

    @PostMapping
    public ResponseEntity<InpatientBilling> processPayment(@RequestBody InpatientBilling billing) {
        try {
            InpatientBilling saved = service.processPayment(billing);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<InpatientBilling> updateBilling(@PathVariable Long id, @RequestBody InpatientBilling billing) {
        try {
            InpatientBilling updated = service.updateBilling(id, billing);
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
