package com.hms.Backend.nurse.service;

import com.hms.Backend.doctor.model.DressingRequest;
import com.hms.Backend.doctor.repository.DressingRequestRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.util.HospitalClockProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class NurseDressingRequestService {

    private final DressingRequestRepository dressingRequestRepository;
    private final NurseContextService nurseContextService;
    private final HospitalClockProvider clockProvider;

    @Transactional
    public DressingRequest acceptRequest(Long id, String username) {
        NurseContextDto context = validateAndGetContext(username);

        DressingRequest request = dressingRequestRepository.findByIdWithLock(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Dressing request not found"));

        validateRoomMatch(context, request);

        if (!"Pending".equalsIgnoreCase(request.getStatus())) {
            log.warn("Nurse {} attempted to accept request {} which is in status {}", username, id, request.getStatus());
            throw new ResponseStatusException(HttpStatus.CONFLICT, "REQUEST_ALREADY_ACCEPTED");
        }

        request.setStatus("Accepted");
        request.setAcceptedById(username);
        request.setAcceptedAt(LocalDateTime.now(clockProvider.getClock()));

        return dressingRequestRepository.save(request);
    }

    @Transactional
    public DressingRequest completeRequest(Long id, String username) {
        NurseContextDto context = validateAndGetContext(username);

        DressingRequest request = dressingRequestRepository.findByIdWithLock(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Dressing request not found"));

        validateRoomMatch(context, request);

        if (!"Accepted".equalsIgnoreCase(request.getStatus())) {
            log.warn("Nurse {} attempted to complete request {} which is in status {}", username, id, request.getStatus());
            throw new ResponseStatusException(HttpStatus.CONFLICT, "REQUEST_ALREADY_COMPLETED");
        }

        request.setStatus("Completed");
        request.setCompletedById(username);
        request.setCompletedAt(LocalDateTime.now(clockProvider.getClock()));

        return dressingRequestRepository.save(request);
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> getDashboardStats(String username) {
        NurseContextDto context = validateAndGetContext(username);

        java.util.List<String> statuses = java.util.Arrays.asList("Pending", "Accepted", "Completed");
        
        java.util.List<DressingRequest> requests = dressingRequestRepository.findOutpatientRequestsByRoomAndStatuses(context.getAssignedWardCode(), statuses);
        
        if (context.getAssignedWardId() != null) {
            requests = requests.stream().filter(req -> 
                req.getDressingRoomId() == null || req.getDressingRoomId().equals(context.getAssignedWardId())
            ).collect(java.util.stream.Collectors.toList());
        }

        long pending = requests.stream().filter(r -> "Pending".equalsIgnoreCase(r.getStatus())).count();
        long accepted = requests.stream().filter(r -> "Accepted".equalsIgnoreCase(r.getStatus())).count();

        LocalDateTime startOfDay = LocalDateTime.now(clockProvider.getClock()).toLocalDate().atStartOfDay();
        LocalDateTime tomorrow = startOfDay.plusDays(1);

        long completedToday = requests.stream()
            .filter(r -> "Completed".equalsIgnoreCase(r.getStatus()))
            .filter(r -> r.getCompletedAt() != null && !r.getCompletedAt().isBefore(startOfDay) && r.getCompletedAt().isBefore(tomorrow))
            .count();

        java.util.Map<String, Object> stats = new java.util.HashMap<>();
        stats.put("pendingRequests", pending);
        stats.put("acceptedRequests", accepted);
        stats.put("completedToday", completedToday);
        stats.put("activeDutyRoom", context.getAssignedWardCode());

        return stats;
    }

    private NurseContextDto validateAndGetContext(String username) {
        if (username == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthenticated");
        }
        
        NurseContextDto context;
        try {
            nurseContextService.requireActiveDuty(username);
            context = nurseContextService.getContextForNurse(username);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "NO_ACTIVE_DUTY");
        }

        if (!"DRESSING_NURSE".equalsIgnoreCase(context.getAssignmentType())) {
            log.warn("User {} is not an active DRESSING_NURSE. Found AssignmentType: {}", username, context.getAssignmentType());
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "NO_ACTIVE_DUTY");
        }
        
        return context;
    }

    private void validateRoomMatch(NurseContextDto context, DressingRequest request) {
        boolean match = false;
        
        // 1. Prefer stable ID matching
        if (context.getAssignedWardId() != null && request.getDressingRoomId() != null) {
            match = context.getAssignedWardId().equals(request.getDressingRoomId());
        } 
        // 2. Fallback to name/code matching
        else if (context.getAssignedWardCode() != null) {
            String roomName = request.getDressingRoomName();
            String roomNum = request.getDressingRoomNumber() != null ? String.valueOf(request.getDressingRoomNumber()) : null;
            
            if (context.getAssignedWardCode().equalsIgnoreCase(roomName) ||
                context.getAssignedWardCode().equalsIgnoreCase("Room " + roomNum) ||
                context.getAssignedWardCode().equalsIgnoreCase("Dressing Room " + roomNum) ||
                context.getAssignedWardCode().equalsIgnoreCase(roomNum)) {
                match = true;
            }
        }
        
        if (!match) {
            log.warn("Room mismatch. Nurse assigned ward ID/Code: {}/{}. Request room ID/Name: {}/{}", 
                    context.getAssignedWardId(), context.getAssignedWardCode(), request.getDressingRoomId(), request.getDressingRoomName());
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "DRESSING_REQUEST_ROOM_MISMATCH");
        }
    }
}
