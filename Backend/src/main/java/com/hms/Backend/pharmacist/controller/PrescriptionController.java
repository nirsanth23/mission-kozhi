package com.hms.Backend.pharmacist.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.hms.Backend.pharmacist.dto.PrescriptionDto;
import com.hms.Backend.pharmacist.service.PrescriptionService;

@RestController
@RequestMapping("/api/pharmacist/prescriptions")
public class PrescriptionController {

    @Autowired
    private PrescriptionService prescriptionService;

    // Keep pending and finished endpoints separate so each client view can be fetched independently.
    @GetMapping("/pending")
    public List<PrescriptionDto> getPending() {
        return prescriptionService.getPendingPrescriptions();
    }

    @GetMapping("/finished")
    public List<PrescriptionDto> getFinished() {
        return prescriptionService.getFinishedPrescriptions();
    }

    @GetMapping("/{id}")
    public PrescriptionDto getById(@PathVariable Long id) {
        return prescriptionService.getPrescriptionById(id);
    }

    // Accept both raw-string and object payloads to stay compatible with existing client calls.
    @PutMapping("/{id}/status")
    public PrescriptionDto updateStatus(@PathVariable Long id, @RequestBody JsonNode payload) {
        // Keep status transitions centralized in the service so validation rules stay consistent.
        return prescriptionService.updatePrescriptionStatus(id, payload);
    }

    @org.springframework.web.bind.annotation.DeleteMapping("/{id}")
    public void deletePrescription(@PathVariable Long id, @org.springframework.web.bind.annotation.RequestParam(value = "reason", required = false) String reason) {
        prescriptionService.deletePrescription(id, reason);
    }
}
