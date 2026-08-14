package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.model.DressingRequest;
import com.hms.Backend.doctor.service.DressingRequestService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/doctor/dressing-requests")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class DressingRequestController {

    private final DressingRequestService service;

    @GetMapping
    public ResponseEntity<List<DressingRequest>> getAllRequests() {
        return ResponseEntity.ok(service.getAllRequests());
    }

    @PostMapping
    public ResponseEntity<?> createRequest(@RequestBody DressingRequest request) {
        try {
            log.info("Received dressing request: patientId={}, dressingType={}", request.getPatientId(), request.getDressingType());
            DressingRequest saved = service.createRequest(request);
            log.info("Dressing request saved with id={}", saved.getId());
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            log.error("Failed to create dressing request", e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
