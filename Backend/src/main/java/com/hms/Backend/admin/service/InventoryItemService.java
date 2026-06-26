package com.hms.Backend.admin.service;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.NOT_FOUND;

import com.hms.Backend.admin.model.InventoryItem;
import com.hms.Backend.admin.repository.InventoryItemRepository;

@Service
public class InventoryItemService {

    private final InventoryItemRepository inventoryItemRepository;

    public InventoryItemService(InventoryItemRepository inventoryItemRepository) {
        this.inventoryItemRepository = inventoryItemRepository;
    }

    @Transactional(readOnly = true)
    public List<InventoryItem> getAllInventoryItems() {
        return inventoryItemRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    @Transactional
    public InventoryItem createInventoryItem(InventoryItem payload) {
        InventoryItem item = new InventoryItem();
        item.setName(payload.getName());
        item.setSku(payload.getSku());
        item.setCategory(payload.getCategory());
        item.setBatchId(payload.getBatchId());
        item.setStock(payload.getStock());
        item.setUnit(payload.getUnit());
        item.setCost(payload.getCost());
        item.setStatus(payload.getStatus());
        item.setStorageLocation(payload.getStorageLocation());
        item.setExpirationDate(payload.getExpirationDate());
        item.setSupplier(payload.getSupplier());
        return inventoryItemRepository.save(item);
    }

    @Transactional
    public InventoryItem updateInventoryItem(Long id, InventoryItem payload) {
        InventoryItem item = findOrThrow(id);
        item.setName(payload.getName());
        item.setSku(payload.getSku());
        item.setCategory(payload.getCategory());
        item.setBatchId(payload.getBatchId());
        item.setStock(payload.getStock());
        item.setUnit(payload.getUnit());
        item.setCost(payload.getCost());
        item.setStatus(payload.getStatus());
        item.setStorageLocation(payload.getStorageLocation());
        item.setExpirationDate(payload.getExpirationDate());
        item.setSupplier(payload.getSupplier());
        return inventoryItemRepository.save(item);
    }

    @Transactional
    public void deleteInventoryItem(Long id) {
        InventoryItem item = findOrThrow(id);
        inventoryItemRepository.delete(item);
    }

    private InventoryItem findOrThrow(Long id) {
        return inventoryItemRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Inventory item not found"));
    }
}
