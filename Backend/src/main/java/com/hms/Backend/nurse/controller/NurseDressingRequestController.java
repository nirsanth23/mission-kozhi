package com.hms.Backend.nurse.controller;

import com.hms.Backend.doctor.model.DressingRequest;
import com.hms.Backend.doctor.repository.DressingRequestRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.List;

@RestController
@RequestMapping("/api/nurse/dressing-requests")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Slf4j
public class NurseDressingRequestController {

    private final DressingRequestRepository dressingRequestRepository;

    @GetMapping("/outpatient")
    public ResponseEntity<List<DressingRequest>> getOutpatientRequests(@RequestParam String roomName) {
        log.info("Fetching outpatient dressing requests for room: {}", roomName);
        List<String> statuses = Arrays.asList("Pending", "Accepted");
        List<DressingRequest> requests = dressingRequestRepository.findOutpatientRequestsByRoomAndStatuses(roomName, statuses);
        return ResponseEntity.ok(requests);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<DressingRequest> updateRequestStatus(@PathVariable Long id, @RequestParam String status) {
        log.info("Updating status for dressing request ID {} to {}", id, status);
        return dressingRequestRepository.findById(id).map(request -> {
            request.setStatus(status);
            DressingRequest saved = dressingRequestRepository.save(request);
            return ResponseEntity.ok(saved);
        }).orElse(ResponseEntity.notFound().build());
    }
}
