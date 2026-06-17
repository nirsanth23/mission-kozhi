package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.InventoryItem;
import com.hms.Backend.receptionist.service.InventoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/receptionist/inventory")
@CrossOrigin(origins = "*")
public class InventoryController {

    @Autowired
    private InventoryService inventoryService;

    @GetMapping("/items")
    public ResponseEntity<List<InventoryItem>> getInventoryItems() {
        return ResponseEntity.ok(inventoryService.getAllInventoryItems());
    }

    @GetMapping("/requisitions")
    public ResponseEntity<List<InventoryItem.Requisition>> getRequisitions() {
        return ResponseEntity.ok(inventoryService.getAllRequisitions());
    }

    @GetMapping("/movements")
    public ResponseEntity<List<InventoryItem.StockMovement>> getStockMovements() {
        return ResponseEntity.ok(inventoryService.getAllStockMovements());
    }

    @PostMapping("/requisitions")
    public ResponseEntity<InventoryItem.Requisition> raiseRequisition(@RequestBody InventoryItem.Requisition requisition) {
        return ResponseEntity.ok(inventoryService.createRequisition(requisition));
    }
}
