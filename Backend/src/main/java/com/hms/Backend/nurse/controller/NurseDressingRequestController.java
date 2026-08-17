package com.hms.Backend.nurse.controller;

import com.hms.Backend.doctor.model.DressingRequest;
import com.hms.Backend.doctor.repository.DressingRequestRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.service.NurseContextService;
import com.hms.Backend.nurse.service.NurseDressingRequestService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/nurse/dressing-requests")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Slf4j
public class NurseDressingRequestController {

    private final DressingRequestRepository dressingRequestRepository;
    private final NurseContextService nurseContextService;
    private final NurseDressingRequestService dressingRequestService;

    @GetMapping("/outpatient")
    public ResponseEntity<List<DressingRequest>> getOutpatientRequests(java.security.Principal principal) {
        if (principal == null || principal.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthenticated");
        }
        
        NurseContextDto context;
        try {
            nurseContextService.requireActiveDuty(principal.getName());
            context = nurseContextService.getContextForNurse(principal.getName());
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "NO_ACTIVE_DUTY");
        }

        if (!"DRESSING_NURSE".equalsIgnoreCase(context.getAssignmentType())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "NO_ACTIVE_DUTY");
        }

        log.info("Fetching outpatient dressing requests for secure room context: {} / {}", context.getAssignedWardId(), context.getAssignedWardCode());
        
        List<String> statuses = Arrays.asList("Pending", "Accepted");
        
        // Fetch using the name method first
        List<DressingRequest> requests = dressingRequestRepository.findOutpatientRequestsByRoomAndStatuses(context.getAssignedWardCode(), statuses);
        
        // Filter by secure ID if available
        if (context.getAssignedWardId() != null) {
            requests = requests.stream().filter(req -> 
                req.getDressingRoomId() == null || req.getDressingRoomId().equals(context.getAssignedWardId())
            ).collect(Collectors.toList());
        }

        return ResponseEntity.ok(requests);
    }

    @GetMapping("/dashboard-stats")
    public ResponseEntity<java.util.Map<String, Object>> getDashboardStats(java.security.Principal principal) {
        if (principal == null || principal.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthenticated");
        }
        
        log.info("Fetching dressing dashboard stats for {}", principal.getName());
        return ResponseEntity.ok(dressingRequestService.getDashboardStats(principal.getName()));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<DressingRequest> updateRequestStatus(@PathVariable Long id, @RequestParam String status, java.security.Principal principal) {
        if (principal == null || principal.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthenticated");
        }
        
        log.info("Attempting to update status for dressing request ID {} to {} by {}", id, status, principal.getName());
        
        if ("Accepted".equalsIgnoreCase(status)) {
            return ResponseEntity.ok(dressingRequestService.acceptRequest(id, principal.getName()));
        } else if ("Completed".equalsIgnoreCase(status)) {
            return ResponseEntity.ok(dressingRequestService.completeRequest(id, principal.getName()));
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "INVALID_DRESSING_STATUS");
        }
    }
}
