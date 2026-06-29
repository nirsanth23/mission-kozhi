package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.LabTestPayment;
import com.hms.Backend.receptionist.service.LabTestPaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/receptionist/lab-test-payments")
public class LabTestPaymentController {

    @Autowired
    private LabTestPaymentService service;

    @GetMapping
    public ResponseEntity<List<LabTestPayment>> getAllPayments() {
        return ResponseEntity.ok(service.getAllPayments());
    }

    @PostMapping
    public ResponseEntity<LabTestPayment> createPayment(@RequestBody LabTestPayment payment) {
        try {
            return ResponseEntity.ok(service.createPayment(payment));
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<LabTestPayment> updatePayment(@PathVariable Long id, @RequestBody LabTestPayment payment) {
        try {
            return ResponseEntity.ok(service.updatePayment(id, payment));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePayment(@PathVariable Long id) {
        try {
            service.deletePayment(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}
