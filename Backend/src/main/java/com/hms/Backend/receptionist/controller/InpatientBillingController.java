package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.InpatientBilling;
import com.hms.Backend.receptionist.service.InpatientBillingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/receptionist/inpatient-billing")
public class InpatientBillingController {

    @Autowired
    private InpatientBillingService service;

    @GetMapping
    public ResponseEntity<List<InpatientBilling>> getTransactions() {
        return ResponseEntity.ok(service.getAllTransactions());
    }

    @GetMapping("/{invoiceId}")
    public ResponseEntity<?> getBillingByInvoiceId(@PathVariable String invoiceId) {
        try {
            return ResponseEntity.ok(service.getBillingByInvoiceId(invoiceId));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/{invoiceId}/pay")
    public ResponseEntity<?> processPayment(@PathVariable String invoiceId, @RequestBody Map<String, String> payload) {
        try {
            String method = payload.get("paymentMethod");
            InpatientBilling saved = service.processPayment(invoiceId, method);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{invoiceId}/use-insurance")
    public ResponseEntity<?> useInsuranceForBilling(@PathVariable String invoiceId) {
        try {
            InpatientBilling saved = service.useInsuranceForBilling(invoiceId);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{invoiceId}/cancel-insurance")
    public ResponseEntity<?> cancelInsuranceForBilling(@PathVariable String invoiceId) {
        try {
            InpatientBilling saved = service.cancelInsuranceForBilling(invoiceId);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PutMapping("/{invoiceId}")
    public ResponseEntity<?> updatePaymentStatus(@PathVariable String invoiceId, @RequestBody Map<String, String> payload) {
        try {
            String method = payload.get("paymentMethod");
            if (method == null || method.isBlank()) {
                method = payload.get("method");
            }
            String status = payload.get("status");
            InpatientBilling saved = service.updatePaymentStatus(invoiceId, method, status);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}
