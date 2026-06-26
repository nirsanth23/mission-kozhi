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

    @PutMapping("/summary")
    public ResponseEntity<Billing> updateSummary(@RequestBody Billing billing) {
        return ResponseEntity.ok(billingService.updateSummary(billing));
    }

    // Temporary stubs to prevent frontend from crashing until it's updated
    @GetMapping("/transactions")
    public ResponseEntity<List<Object>> getTransactions() {
        return ResponseEntity.ok(List.of());
    }

    @PostMapping("/process")
    public ResponseEntity<Object> processPayment(@RequestBody Object billing) {
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<Object> updateBilling(@PathVariable Long id, @RequestBody Object billing) {
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBilling(@PathVariable Long id) {
        return ResponseEntity.ok().build();
    }
}
