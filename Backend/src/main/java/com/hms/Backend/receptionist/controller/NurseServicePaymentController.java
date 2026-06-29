package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.NurseServicePayment;
import com.hms.Backend.receptionist.service.NurseServicePaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/receptionist/nurse-service-payments")
public class NurseServicePaymentController {

    @Autowired
    private NurseServicePaymentService service;

    @GetMapping
    public ResponseEntity<List<NurseServicePayment>> getAllPayments() {
        return ResponseEntity.ok(service.getAllPayments());
    }

    @PostMapping
    public ResponseEntity<NurseServicePayment> createPayment(@RequestBody NurseServicePayment payment) {
        try {
            return ResponseEntity.ok(service.createPayment(payment));
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<NurseServicePayment> updatePayment(@PathVariable Long id, @RequestBody NurseServicePayment payment) {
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
