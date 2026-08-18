package com.hms.Backend.pharmacist.controller;

import com.hms.Backend.pharmacist.model.PharmacySupplyRequest;
import com.hms.Backend.pharmacist.service.PharmacySupplyRequestService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/pharmacist/supply-requests", "/api/admin/pharmacy-supply-requests"})
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174"})
public class PharmacySupplyRequestController {

    @Autowired
    private PharmacySupplyRequestService requestService;

    @GetMapping
    public List<PharmacySupplyRequest> getAllRequests() {
        return requestService.getAllRequests();
    }

    @GetMapping("/pending")
    public List<PharmacySupplyRequest> getPendingRequests() {
        return requestService.getPendingRequests();
    }

    @GetMapping("/medicine/{medicineId}/pending")
    public ResponseEntity<PharmacySupplyRequest> getPendingForMedicine(@PathVariable Long medicineId) {
        return requestService.getPendingRequestForMedicine(medicineId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/{id}")
    public ResponseEntity<PharmacySupplyRequest> getById(@PathVariable Long id) {
        return requestService.getRequestById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<PharmacySupplyRequest> createRequest(@RequestBody PharmacySupplyRequest request) {
        PharmacySupplyRequest saved = requestService.createRequest(request);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<PharmacySupplyRequest> approveRequest(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> payload) {
        Integer quantity = null;
        String processedBy = null;
        if (payload != null) {
            if (payload.containsKey("quantity") && payload.get("quantity") != null) {
                try {
                    quantity = Integer.parseInt(payload.get("quantity").toString());
                } catch (Exception ignored) {}
            }
            if (payload.containsKey("processedBy") && payload.get("processedBy") != null) {
                processedBy = payload.get("processedBy").toString();
            }
        }
        PharmacySupplyRequest approved = requestService.approveRequest(id, quantity, processedBy);
        return ResponseEntity.ok(approved);
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<PharmacySupplyRequest> rejectRequest(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> payload) {
        String reason = null;
        String processedBy = null;
        if (payload != null) {
            if (payload.containsKey("reason") && payload.get("reason") != null) {
                reason = payload.get("reason").toString();
            }
            if (payload.containsKey("processedBy") && payload.get("processedBy") != null) {
                processedBy = payload.get("processedBy").toString();
            }
        }
        PharmacySupplyRequest rejected = requestService.rejectRequest(id, reason, processedBy);
        return ResponseEntity.ok(rejected);
    }
}
