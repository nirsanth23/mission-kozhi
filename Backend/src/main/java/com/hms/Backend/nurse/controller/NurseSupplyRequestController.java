package com.hms.Backend.nurse.controller;

import com.hms.Backend.nurse.dto.CreateSupplyRequestDto;
import com.hms.Backend.nurse.dto.NurseSupplyItemDto;
import com.hms.Backend.nurse.dto.NurseSupplyRequestDto;
import com.hms.Backend.nurse.service.NurseSupplyRequestService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/nurse/supply-requests")
@CrossOrigin
public class NurseSupplyRequestController {

    @Autowired
    private NurseSupplyRequestService supplyRequestService;

    @Autowired
    private com.hms.Backend.nurse.service.NurseContextService nurseContextService;

    @GetMapping("/items")
    public ResponseEntity<List<NurseSupplyItemDto>> getAvailableItems() {
        return ResponseEntity.ok(supplyRequestService.getAvailableItems());
    }

    @PostMapping
    public ResponseEntity<?> createRequest(@RequestBody CreateSupplyRequestDto dto) {
        try {
            return ResponseEntity.ok(supplyRequestService.createRequest(dto));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/my")
    public ResponseEntity<List<NurseSupplyRequestDto>> getMyRequests() {
        return ResponseEntity.ok(supplyRequestService.getMyRequests());
    }

    @GetMapping("/pending")
    public ResponseEntity<List<NurseSupplyRequestDto>> getPendingRequests() {
        return ResponseEntity.ok(supplyRequestService.getPendingRequests());
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<NurseSupplyRequestDto> approveRequest(
            @PathVariable Long id, 
            @RequestParam Integer approvedQty,
            java.security.Principal principal) {
        
        String username = checkApprovalPermission(principal);
        return ResponseEntity.ok(supplyRequestService.approveRequest(id, approvedQty, username));
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<NurseSupplyRequestDto> rejectRequest(
            @PathVariable Long id, 
            @RequestParam String remarks,
            java.security.Principal principal) {
        
        String username = checkApprovalPermission(principal);
        return ResponseEntity.ok(supplyRequestService.rejectRequest(id, remarks, username));
    }

    private String checkApprovalPermission(java.security.Principal principal) {
        if (principal == null) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        String username = principal.getName();
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        
        boolean isAdmin = auth != null && auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if (!isAdmin) {
            nurseContextService.requireActiveDuty(username);
            com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(username);
            boolean isHeadNurse = "HEAD_NURSE".equalsIgnoreCase(context.getAssignmentType());
            boolean isIncharge = Boolean.TRUE.equals(context.getIsIncharge());
            if (!isHeadNurse && !isIncharge) {
                throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN, "Only Head Nurse or Ward Incharge can process supply requests.");
            }
        }
        return username;
    }

    @PostMapping("/direct-transfer")
    public ResponseEntity<NurseSupplyRequestDto> createDirectTransfer(
            @RequestParam Long itemId,
            @RequestParam String itemName,
            @RequestParam Integer quantity,
            @RequestParam String wardCode,
            @RequestParam(defaultValue = "admin") String username) {
        return ResponseEntity.ok(supplyRequestService.createDirectTransfer(itemId, itemName, quantity, wardCode, username));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<?> cancelRequest(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(supplyRequestService.cancelRequest(id));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/stock-movements")
    public ResponseEntity<List<com.hms.Backend.admin.model.StockMovement>> getWardStockMovements() {
        return ResponseEntity.ok(supplyRequestService.getWardStockMovements());
    }
}
