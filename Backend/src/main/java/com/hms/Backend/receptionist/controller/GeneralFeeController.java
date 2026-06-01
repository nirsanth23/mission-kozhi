package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.GeneralFee;
import com.hms.Backend.receptionist.repository.GeneralFeeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/generalfee")
public class GeneralFeeController {
    // API endpoints for managing consultation and general fees.

    @Autowired
    private com.hms.Backend.receptionist.service.GeneralFeeService service;

    // Retrieve all general fee records
    @GetMapping
    public List<GeneralFee> getAllGeneralFees() {
        return service.getAllGeneralFees();
    }

    // Create a new general fee record
    @PostMapping
    public GeneralFee createGeneralFee(@RequestBody GeneralFee fee) {
        return service.saveGeneralFee(fee);
    }

    // Update an existing general fee record by ID
    @PutMapping("/{id}")
    public ResponseEntity<GeneralFee> updateGeneralFee(@PathVariable Long id, @RequestBody GeneralFee feeDetails) {
        try {
            return ResponseEntity.ok(service.updateGeneralFee(id, feeDetails));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{invoiceId}")
    public ResponseEntity<?> deleteGeneralFee(@PathVariable String invoiceId) {
        service.deleteGeneralFeeByInvoiceId(invoiceId);
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/status/{patientId}/{date}")
    public ResponseEntity<?> updateStatusByPatientAndDate(
            @PathVariable String patientId,
            @PathVariable String date,
            @RequestBody String status) {
        service.updateStatusByPatientAndDate(patientId, date, status);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/by-patient/{patientId}/{date}")
    public ResponseEntity<?> deleteByPatientAndDate(
            @PathVariable String patientId,
            @PathVariable String date) {
        service.deleteByPatientIdAndDate(patientId, date);
        return ResponseEntity.ok().build();
    }
}
