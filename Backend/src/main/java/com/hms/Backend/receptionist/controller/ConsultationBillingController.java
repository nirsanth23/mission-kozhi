package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.ConsultationBilling;
import com.hms.Backend.receptionist.service.ConsultationBillingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/receptionist/consultation-billing")
public class ConsultationBillingController {

    @Autowired
    private ConsultationBillingService service;

    @GetMapping
    public ResponseEntity<List<ConsultationBilling>> getTransactions() {
        return ResponseEntity.ok(service.getAllTransactions());
    }

    @PostMapping
    public ResponseEntity<ConsultationBilling> processPayment(@RequestBody ConsultationBilling billing) {
        try {
            ConsultationBilling saved = service.processPayment(billing);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<ConsultationBilling> updateBilling(@PathVariable Long id, @RequestBody ConsultationBilling billing) {
        try {
            ConsultationBilling updated = service.updateBilling(id, billing);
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
