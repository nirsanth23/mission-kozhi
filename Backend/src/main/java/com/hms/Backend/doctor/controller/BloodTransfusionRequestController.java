package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.model.BloodTransfusionRequest;
import com.hms.Backend.doctor.service.BloodTransfusionRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/doctor/blood-requests")
@RequiredArgsConstructor
public class BloodTransfusionRequestController {

    private final BloodTransfusionRequestService service;

    @GetMapping
    public ResponseEntity<List<BloodTransfusionRequest>> getPendingRequests() {
        return ResponseEntity.ok(service.getPendingRequests());
    }

    @PostMapping
    public ResponseEntity<BloodTransfusionRequest> createRequest(@RequestBody BloodTransfusionRequest request) {
        return ResponseEntity.ok(service.createRequest(request));
    }
}
