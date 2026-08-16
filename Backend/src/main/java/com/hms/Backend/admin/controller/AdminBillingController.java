package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.*;
import com.hms.Backend.admin.model.AdminInvoice;
import com.hms.Backend.admin.service.AdminBillingService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.hms.Backend.admin.annotation.Auditable;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin/billing")
public class AdminBillingController {

    private final AdminBillingService billingService;

    public AdminBillingController(AdminBillingService billingService) {
        this.billingService = billingService;
    }

    @GetMapping("/dashboard")
    @Auditable(action = "VIEW", module = "Billing")
    public ResponseEntity<AdminBillingDashboardDto> getDashboardStats() {
        return ResponseEntity.ok(billingService.getDashboardStats());
    }

    @GetMapping("/invoices")
    public ResponseEntity<Page<AdminInvoiceDto>> getInvoices(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String status) {
        
        Specification<AdminInvoice> spec = (root, query, cb) -> {
            if (status != null && !status.isEmpty() && !"All".equalsIgnoreCase(status)) {
                return cb.equal(root.get("status"), status);
            }
            return cb.conjunction();
        };
        
        return ResponseEntity.ok(billingService.getInvoices(spec, PageRequest.of(page, size, Sort.by("createdAt").descending())));
    }

    @PostMapping("/invoices")
    public ResponseEntity<AdminInvoiceDto> createInvoice(@Valid @RequestBody CreateInvoiceRequestDto req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(billingService.createInvoice(req));
    }

    @GetMapping("/invoices/{id}")
    @Auditable(action = "VIEW", module = "Billing")
    public ResponseEntity<AdminInvoiceDto> getInvoice(@PathVariable Long id) {
        AdminInvoiceDto dto = billingService.getInvoice(id);
        return dto != null ? ResponseEntity.ok(dto) : ResponseEntity.notFound().build();
    }

    @PutMapping("/invoices/{id}")
    public ResponseEntity<AdminInvoiceDto> updateBillingDetails(@PathVariable Long id, @RequestBody BillingRequestDto req) {
        return ResponseEntity.ok(billingService.updateBillingDetails(id, req));
    }

    @PutMapping("/invoices/{id}/lock")
    public ResponseEntity<AdminInvoiceDto> lockInvoice(@PathVariable Long id) {
        return ResponseEntity.ok(billingService.lockInvoice(id));
    }

    @GetMapping("/transactions")
    public ResponseEntity<Page<AdminTransactionDto>> getRecentTransactions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(billingService.getRecentTransactions(PageRequest.of(page, size)));
    }

    @PostMapping("/invoices/{id}/payment")
    public ResponseEntity<AdminTransactionDto> processPayment(@PathVariable Long id, @Valid @RequestBody TransactionRequestDto req) {
        return ResponseEntity.ok(billingService.processPayment(id, req));
    }

    @PostMapping("/invoices/{id}/refund")
    public ResponseEntity<AdminTransactionDto> processRefund(@PathVariable Long id, 
                                                             @Valid @RequestBody TransactionRequestDto req, 
                                                             @RequestParam String reason) {
        return ResponseEntity.ok(billingService.processRefund(id, req, reason));
    }

    @GetMapping("/transactions/{transactionId}/receipt")
    @Auditable(action = "VIEW", module = "Billing")
    public ResponseEntity<AdminReceiptDto> getReceipt(@PathVariable String transactionId) {
        return ResponseEntity.ok(billingService.getReceiptForTransaction(transactionId));
    }
}
