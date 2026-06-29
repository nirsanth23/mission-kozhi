package com.hms.Backend.admin.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.annotation.Auditable;
import com.hms.Backend.admin.model.BloodRequest;
import com.hms.Backend.admin.service.BloodRequestService;

@RestController
@RequestMapping("/api/admin/blood-requests")
public class BloodRequestController {

    private final BloodRequestService service;

    public BloodRequestController(BloodRequestService service) {
        this.service = service;
    }

    @GetMapping
    public List<BloodRequest> getAllRequests() {
        return service.getAllRequests();
    }

    @PostMapping
    @Auditable(action = "CREATE", module = "Blood Bank")
    public BloodRequest createRequest(@RequestBody BloodRequest request) {
        return service.createRequest(request);
    }

    @PutMapping("/{id}/status")
    @Auditable(action = "UPDATE", module = "Blood Bank")
    public BloodRequest updateRequestStatus(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        String status = payload.get("status");
        String rejectionReason = payload.get("rejectionReason");
        return service.updateRequestStatus(id, status, rejectionReason);
    }

    @DeleteMapping("/{id}")
    @Auditable(action = "DELETE", module = "Blood Bank")
    public void deleteRequest(@PathVariable Long id) {
        service.deleteRequest(id);
    }
}
