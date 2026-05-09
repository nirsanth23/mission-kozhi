package com.hms.Backend.lab.controller;

import com.hms.Backend.admin.dto.LabTechnicianDto;
import com.hms.Backend.lab.dto.*;
import com.hms.Backend.lab.model.*;
import com.hms.Backend.lab.service.LabInventoryService;
import com.hms.Backend.lab.service.LabPortalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/lab/inventory")
@RequiredArgsConstructor
@PreAuthorize("hasRole('LAB_TECHNICIAN')")
public class LabInventoryController {

    private final LabInventoryService labInventoryService;
    private final LabPortalService labPortalService;

    // Helper to get current technician's lab
    private String getTechnicianLab() {
        LabTechnicianDto profile = labPortalService.getCurrentlyLoggedInTechnicianProfile();
        return profile.getAssignedLab();
    }

    // Fetch all inventory items for technician's lab
    @GetMapping("/items")
    public ResponseEntity<List<LabInventoryItemDto>> getItems() {
        return ResponseEntity.ok(labInventoryService.getItemsByLab(getTechnicianLab()));
    }

    // Get details for a specific inventory item
    @GetMapping("/items/{itemId}")
    public ResponseEntity<LabInventoryItemDto> getItem(@PathVariable Long itemId) {
        // Here we could add a check if item belongs to tech's lab
        return ResponseEntity.ok(labInventoryService.getItemsByLab(getTechnicianLab()).stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Item not found in your lab")));
    }

    // Add a new item to lab inventory
    @PostMapping("/items")
    public ResponseEntity<LabInventoryItemDto> addItem(@Valid @RequestBody AddInventoryItemRequest request) {
        String techLab = getTechnicianLab();
        if (!techLab.equalsIgnoreCase(request.getLabCategory())) {
            throw new org.springframework.web.server.ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only add items to your assigned lab: " + techLab);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(labInventoryService.addInventoryItem(request));
    }

    // Increase stock level for an inventory item
    @PostMapping("/items/{itemId}/add-stock")
    public ResponseEntity<LabInventoryItemDto> addStock(@PathVariable Long itemId,
            @Valid @RequestBody AddStockRequest request) {
        return ResponseEntity.ok(labInventoryService.addStock(itemId, request));
    }

    // Record item wastage or disposal
    @PostMapping("/items/{itemId}/wastage")
    public ResponseEntity<LabInventoryItemDto> logWastage(@PathVariable Long itemId,
            @Valid @RequestBody WastageRequest request) {
        return ResponseEntity.ok(labInventoryService.logWastage(itemId, request));
    }

    // Manually correct stock level
    @PostMapping("/items/{itemId}/adjust")
    public ResponseEntity<LabInventoryItemDto> adjustStock(@PathVariable Long itemId,
            @Valid @RequestBody AdjustmentRequest request) {
        return ResponseEntity.ok(labInventoryService.adjustStock(itemId, request));
    }

    // Modify inventory item details
    @PatchMapping("/items/{itemId}")
    public ResponseEntity<LabInventoryItemDto> updateItem(@PathVariable Long itemId,
            @RequestBody UpdateInventoryItemRequest request) {
        return ResponseEntity.ok(labInventoryService.updateInventoryItem(itemId, request));
    }

    // Fetch active stock alerts for lab
    @GetMapping("/alerts")
    public ResponseEntity<List<LabInventoryAlertDto>> getAlerts() {
        return ResponseEntity.ok(labInventoryService.getActiveAlerts(getTechnicianLab()));
    }

    // Dismiss or acknowledge a stock alert
    @PostMapping("/alerts/{alertId}/acknowledge")
    public ResponseEntity<Void> acknowledgeAlert(@PathVariable Long alertId) {
        labInventoryService.acknowledgeAlert(alertId);
        return ResponseEntity.ok().build();
    }

    // Get reagent usage configurations for tests
    @GetMapping("/reagent-configs")
    public ResponseEntity<List<LabTestReagentConfig>> getReagentConfigs() {
        return ResponseEntity.ok(labInventoryService.getReagentConfigs(getTechnicianLab()));
    }

    // Define reagent usage for a specific test
    @PostMapping("/reagent-configs")
    public ResponseEntity<LabTestReagentConfig> addReagentConfig(@Valid @RequestBody AddReagentConfigRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(labInventoryService.addReagentConfig(request));
    }


    // Generate report of stock usage over time
    @GetMapping("/reports/consumption")
    public ResponseEntity<ConsumptionReportDto> getConsumptionReport(
            @RequestParam String fromDate,
            @RequestParam String toDate) {
        return ResponseEntity.ok(labInventoryService.getConsumptionReport(getTechnicianLab(), LocalDate.parse(fromDate),
                LocalDate.parse(toDate)));
    }

    // Generate report of items below threshold
    @GetMapping("/reports/low-stock")
    public ResponseEntity<List<LabInventoryItemDto>> getLowStockReport() {
        return ResponseEntity.ok(labInventoryService.getLowStockReport(getTechnicianLab()));
    }

    // Generate report of items nearing expiry
    @GetMapping("/reports/expiry")
    public ResponseEntity<List<Map<String, Object>>> getExpiryReport() {
        return ResponseEntity.ok(labInventoryService.getExpiryReport(getTechnicianLab()));
    }

    // Fetch transaction history for an item
    @GetMapping("/items/{itemId}/history")
    public ResponseEntity<List<LabInventoryTransaction>> getItemHistory(@PathVariable Long itemId) {
        return ResponseEntity.ok(labInventoryService.getItemTransactionHistory(itemId));
    }
}
