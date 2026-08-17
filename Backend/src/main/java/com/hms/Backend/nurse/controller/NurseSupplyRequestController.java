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
            @RequestParam(defaultValue = "admin") String username) {
        return ResponseEntity.ok(supplyRequestService.approveRequest(id, approvedQty, username));
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<NurseSupplyRequestDto> rejectRequest(
            @PathVariable Long id, 
            @RequestParam String remarks,
            @RequestParam(defaultValue = "admin") String username) {
        return ResponseEntity.ok(supplyRequestService.rejectRequest(id, remarks, username));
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
