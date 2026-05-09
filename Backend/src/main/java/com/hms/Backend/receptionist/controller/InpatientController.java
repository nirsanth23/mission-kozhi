package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.service.InpatientService;
import com.hms.Backend.nurse.service.NurseInpatientBillingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inpatient")
public class InpatientController {
    // API endpoints for managing ward admissions and discharges.

    @Autowired
    private InpatientService inpatientService;

    @Autowired
    private NurseInpatientBillingService nurseInpatientBillingService;

    @GetMapping
    public ResponseEntity<List<Inpatient>> getAllInpatients() {
        return ResponseEntity.ok(inpatientService.getAllInpatients());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Inpatient> getInpatientById(@PathVariable Long id) {
        return inpatientService.getInpatientById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Create a new inpatient record
    @PostMapping
    public ResponseEntity<Inpatient> createInpatient(@RequestBody Inpatient inpatient) {
        Inpatient savedInpatient = inpatientService.saveInpatient(inpatient);
        return new ResponseEntity<>(savedInpatient, HttpStatus.CREATED);
    }

    // Update an existing inpatient record
    @PutMapping("/{id}")
    public ResponseEntity<Inpatient> updateInpatient(
            @PathVariable Long id, @RequestBody Inpatient inpatientDetails) {
        try {
            Inpatient updatedInpatient = inpatientService.updateInpatient(id, inpatientDetails);
            return ResponseEntity.ok(updatedInpatient);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteInpatient(@PathVariable Long id) {
        inpatientService.deleteInpatient(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/discharge")
    public ResponseEntity<Inpatient> dischargeInpatient(@PathVariable Long id) {
        try {
            Inpatient discharged = inpatientService.dischargeInpatient(id);
            return ResponseEntity.ok(discharged);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/{id}/re-admit")
    public ResponseEntity<Inpatient> reAdmitInpatient(@PathVariable Long id) {
        try {
            Inpatient reAdmitted = inpatientService.reAdmitInpatient(id);
            return ResponseEntity.ok(reAdmitted);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // Nursing charges breakdown for a specific inpatient
    @GetMapping("/{id}/nursing-charges")
    public ResponseEntity<Map<String, Object>> getNursingCharges(@PathVariable Long id) {
        return inpatientService.getInpatientById(id)
                .map(ip -> ResponseEntity.ok(nurseInpatientBillingService.getBillingBreakdown(ip.getPatientId())))
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}/payment")
    public ResponseEntity<Inpatient> updatePaymentStatus(
            @PathVariable Long id, @RequestBody Map<String, Object> body) {
        try {
            String paymentStatus = (String) body.get("paymentStatus");
            java.math.BigDecimal totalAmount = body.get("totalAmount") != null
                    ? new java.math.BigDecimal(body.get("totalAmount").toString())
                    : null;
            Inpatient updated = inpatientService.updatePaymentStatus(id, paymentStatus, totalAmount);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PatchMapping("/{id}/discharge-date")
    public ResponseEntity<Inpatient> updateDischargeDate(
            @PathVariable Long id, @RequestBody Map<String, String> body) {
        try {
            String newDate = body.get("dischargeDate");
            Inpatient updated = inpatientService.updateDischargeDate(id, newDate);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
