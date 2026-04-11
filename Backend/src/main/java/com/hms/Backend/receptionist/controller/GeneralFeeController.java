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

    @Autowired
    private GeneralFeeRepository repository;

    @GetMapping
    public List<GeneralFee> getAllGeneralFees() {
        return repository.findAll();
    }

    @PostMapping
    public GeneralFee createGeneralFee(@RequestBody GeneralFee fee) {
        return repository.save(fee);
    }

    @PutMapping("/{id}")
    public ResponseEntity<GeneralFee> updateGeneralFee(@PathVariable Long id, @RequestBody GeneralFee feeDetails) {
        return repository.findById(id).map(fee -> {
            fee.setInvoiceId(feeDetails.getInvoiceId());
            fee.setPatientId(feeDetails.getPatientId());
            fee.setPatientName(feeDetails.getPatientName());
            fee.setDoctorName(feeDetails.getDoctorName());
            fee.setDepartment(feeDetails.getDepartment());
            fee.setDate(feeDetails.getDate());
            fee.setTotalAmount(feeDetails.getTotalAmount());
            fee.setStatus(feeDetails.getStatus());
            return ResponseEntity.ok(repository.save(fee));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{invoiceId}")
    public ResponseEntity<?> deleteGeneralFee(@PathVariable String invoiceId) {
        return repository.findByInvoiceId(invoiceId).map(fee -> {
            repository.delete(fee);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/status/{patientId}/{date}")
    public ResponseEntity<?> updateStatusByPatientAndDate(
            @PathVariable String patientId,
            @PathVariable String date,
            @RequestBody String status) {
        String cleanStatus = status.replace("\"", "");
        List<GeneralFee> fees = repository.findAll();
        for (GeneralFee fee : fees) {
            if (fee.getPatientId() != null && fee.getPatientId().equals(patientId) && 
                fee.getDate() != null && fee.getDate().equals(date)) {
                fee.setStatus(cleanStatus);
                repository.save(fee);
            }
        }
        return ResponseEntity.ok().build();
    }
}
