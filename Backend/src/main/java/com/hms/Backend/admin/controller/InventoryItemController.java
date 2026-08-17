package com.hms.Backend.admin.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.InventoryItem;
import com.hms.Backend.admin.model.InventoryItemStockBatch;
import com.hms.Backend.admin.service.InventoryItemService;

@RestController
@RequestMapping("/api/admin/inventory")
public class InventoryItemController {

    private final InventoryItemService inventoryItemService;

    public InventoryItemController(InventoryItemService inventoryItemService) {
        this.inventoryItemService = inventoryItemService;
    }

    @GetMapping
    public List<InventoryItem> getAllInventoryItems() {
        return inventoryItemService.getAllInventoryItems();
    }

    @PostMapping
    public InventoryItem createInventoryItem(@RequestBody InventoryItem item) {
        return inventoryItemService.createInventoryItem(item);
    }

    @PutMapping("/{id}")
    public InventoryItem updateInventoryItem(@PathVariable Long id, @RequestBody InventoryItem item) {
        return inventoryItemService.updateInventoryItem(id, item);
    }

    @PostMapping("/{id}/batches")
    public InventoryItem addStockBatch(@PathVariable Long id, @RequestBody InventoryItemStockBatch batch) {
        return inventoryItemService.addStockBatch(id, batch);
    }

    @DeleteMapping("/{id}")
    public void deleteInventoryItem(
            @PathVariable Long id, 
            @org.springframework.web.bind.annotation.RequestParam(value = "reason", required = false) String reason
    ) {
        inventoryItemService.deleteInventoryItem(id, reason);
    }

    @DeleteMapping("/{itemId}/batches/{batchId}")
    public InventoryItem deleteStockBatch(
            @PathVariable Long itemId, 
            @PathVariable Long batchId,
            @org.springframework.web.bind.annotation.RequestParam(value = "reason", required = false) String reason
    ) {
        return inventoryItemService.deleteStockBatch(itemId, batchId, reason);
    }

    @PutMapping("/{itemId}/batches/{batchId}")
    public InventoryItem updateStockBatch(
            @PathVariable Long itemId,
            @PathVariable Long batchId,
            @RequestBody InventoryItemStockBatch batch
    ) {
        return inventoryItemService.updateStockBatch(itemId, batchId, batch);
    }

    @PostMapping("/{itemId}/batches/{batchId}/merge-return")
    public InventoryItem mergeReturnBatch(
            @PathVariable Long itemId,
            @PathVariable Long batchId
    ) {
        return inventoryItemService.mergeReturnBatch(itemId, batchId);
    }
}
