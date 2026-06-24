package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.Billing;
import com.hms.Backend.receptionist.service.BillingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/receptionist/billing")
public class BillingController {

    @Autowired
    private BillingService billingService;

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getSummary() {
        return ResponseEntity.ok(billingService.getBillingSummary());
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<Billing>> getTransactions() {
        return ResponseEntity.ok(billingService.getAllTransactions());
    }

    @PostMapping("/process")
    public ResponseEntity<Billing> processPayment(@RequestBody Billing billing) {
        try {
            Billing saved = billingService.processPayment(billing);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Billing> updateBilling(@PathVariable Long id, @RequestBody Billing billing) {
        try {
            Billing updated = billingService.updateBilling(id, billing);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBilling(@PathVariable Long id) {
        try {
            billingService.deleteBilling(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}
