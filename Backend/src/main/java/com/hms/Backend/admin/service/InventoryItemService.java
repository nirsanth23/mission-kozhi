package com.hms.Backend.admin.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.NOT_FOUND;

import com.hms.Backend.admin.model.InventoryItem;
import com.hms.Backend.admin.model.InventoryItemStockBatch;
import com.hms.Backend.admin.model.StockMovement;
import com.hms.Backend.admin.repository.InventoryItemRepository;
import com.hms.Backend.admin.repository.InventoryItemStockBatchRepository;
import com.hms.Backend.admin.repository.StockMovementRepository;
import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.repository.DisposalRecordRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import java.time.LocalDateTime;

@Service
public class InventoryItemService {

    private final InventoryItemRepository inventoryItemRepository;
    private final InventoryItemStockBatchRepository stockBatchRepository;
    private final StockMovementRepository stockMovementRepository;
    private final DisposalRecordRepository disposalRecordRepository;

    public InventoryItemService(
            InventoryItemRepository inventoryItemRepository,
            InventoryItemStockBatchRepository stockBatchRepository,
            StockMovementRepository stockMovementRepository,
            DisposalRecordRepository disposalRecordRepository
    ) {
        this.inventoryItemRepository = inventoryItemRepository;
        this.stockBatchRepository = stockBatchRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.disposalRecordRepository = disposalRecordRepository;
    }

    private String getCurrentUsername() {
        try {
            var auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated()) {
                return auth.getName();
            }
        } catch (Exception ignored) {}
        return "Admin";
    }

    @Transactional
    public List<InventoryItem> getAllInventoryItems() {
        List<InventoryItem> items = inventoryItemRepository.findAll(Sort.by(Sort.Direction.DESC, "id")).stream()
                .filter(item -> item.getDeleted() == null || !item.getDeleted())
                .toList();
        items.forEach(item -> {
            ensureInitialBatchExists(item);
            syncStockFromBatches(item);
        });
        return items;
    }

    @Transactional
    public InventoryItem createInventoryItem(InventoryItem payload) {
        if (payload.getSupplier() == null || payload.getSupplier().trim().isEmpty()) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Supplier is required."
            );
        }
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
        InventoryItem saved = inventoryItemRepository.save(item);
        String sku = saved.getSku() != null && !saved.getSku().isBlank() ? saved.getSku() : "ITEM-" + saved.getId();
        String initialBatchId = sku + "-B1";
        saved.setBatchId(initialBatchId);
        saved = inventoryItemRepository.save(saved);

        InventoryItemStockBatch batch = new InventoryItemStockBatch();
        batch.setInventoryItem(saved);
        batch.setBatchId(initialBatchId);
        batch.setQuantity(saved.getStock() != null ? saved.getStock() : 0);
        batch.setManufacturingDate(LocalDate.now().toString());
        batch.setExpiryDate(saved.getExpirationDate() != null ? saved.getExpirationDate().toString() : "");
        batch.setDeleted(false);
        stockBatchRepository.save(batch);

        recordInventoryStockMovement(
                saved,
                saved.getStock(),
                "IN",
                "Admin Inventory Registration",
                "Admin (Inventory Registration)"
        );
        return saved;
    }

    @Transactional
    public InventoryItem addStockBatch(Long itemId, InventoryItemStockBatch batchInput) {
        InventoryItem item = findOrThrow(itemId);

        int nextBatchNum = 1;
        if (item.getStockBatches() != null) {
            nextBatchNum = item.getStockBatches().size() + 1;
        }
        String autoBatchId = item.getSku() + "-B" + nextBatchNum;

        InventoryItemStockBatch batch = new InventoryItemStockBatch();
        batch.setInventoryItem(item);
        batch.setBatchId(batchInput.getBatchId() != null && !batchInput.getBatchId().isBlank() ? batchInput.getBatchId() : autoBatchId);
        batch.setQuantity(batchInput.getQuantity() != null ? batchInput.getQuantity() : 0);
        batch.setManufacturingDate(batchInput.getManufacturingDate() != null ? batchInput.getManufacturingDate() : LocalDate.now().toString());
        batch.setExpiryDate(batchInput.getExpiryDate() != null ? batchInput.getExpiryDate() : "");
        batch.setDeleted(false);
        stockBatchRepository.save(batch);

        item.setBatchId(batch.getBatchId());
        item.setStock(getActiveBatchTotal(item));
        inventoryItemRepository.save(item);

        recordInventoryStockMovement(
                item,
                batch.getQuantity(),
                "IN",
                "Admin Inventory Restock",
                "Admin (Inventory Stock Batch)"
        );

        return getInventoryItemById(itemId);
    }

    @Transactional
    public InventoryItem updateInventoryItem(Long id, InventoryItem payload) {
        InventoryItem item = findOrThrow(id);
        ensureInitialBatchExists(item);
        int previousStock = getActiveBatchTotal(item);
        Integer requestedStock = payload.getStock();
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
        InventoryItem saved = inventoryItemRepository.save(item);

        int nextStock = requestedStock != null ? requestedStock : previousStock;
        int delta = nextStock - previousStock;
        if (delta > 0) {
            InventoryItemStockBatch batch = createAdjustmentBatch(saved, delta);
            recordInventoryStockMovement(
                    saved,
                    delta,
                    "IN",
                    "Admin Inventory Restock",
                    "Admin (Inventory Stock Update)"
            );
            saved.setBatchId(batch.getBatchId());
        } else if (delta < 0) {
            deductFromBatches(saved, Math.abs(delta));
        }

        saved.setStock(getActiveBatchTotal(saved));
        inventoryItemRepository.save(saved);

        return getInventoryItemById(id);
    }

    @Transactional
    public InventoryItem deleteStockBatch(Long itemId, Long batchId, String reason) {
        InventoryItem item = findOrThrow(itemId);
        InventoryItemStockBatch batch = stockBatchRepository.findById(batchId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Inventory stock batch not found"));
        if (batch.getInventoryItem() == null || !itemId.equals(batch.getInventoryItem().getId())) {
            throw new ResponseStatusException(NOT_FOUND, "Inventory stock batch not found for this item");
        }

        batch.setDeleted(true);
        stockBatchRepository.save(batch);

        item.setStock(getActiveBatchTotal(item));
        inventoryItemRepository.save(item);

        DisposalRecord record = new DisposalRecord();
        record.setRecordType("STOCK_BATCH");
        record.setOriginalId(batch.getId());
        record.setReferenceCode(batch.getBatchId());
        record.setItemName(item.getName() + " (Batch " + batch.getBatchId() + ")");
        record.setReason(reason != null && !reason.trim().isEmpty() ? reason : "Deleted");
        record.setDetails("Item ID: " + itemId + ", Batch ID: " + batch.getBatchId() + ", Quantity: " + batch.getQuantity() + ", Expiry: " + batch.getExpiryDate());
        record.setDisposedAt(LocalDateTime.now());
        record.setDisposedBy(getCurrentUsername());
        disposalRecordRepository.save(record);

        return getInventoryItemById(itemId);
    }

    @Transactional
    public InventoryItem updateStockBatch(Long itemId, Long batchId, InventoryItemStockBatch batchInput) {
        InventoryItem item = findOrThrow(itemId);
        InventoryItemStockBatch batch = stockBatchRepository.findById(batchId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Inventory stock batch not found"));
        if (batch.getInventoryItem() == null || !itemId.equals(batch.getInventoryItem().getId())) {
            throw new ResponseStatusException(NOT_FOUND, "Inventory stock batch not found for this item");
        }

        if (batchInput.getQuantity() != null) batch.setQuantity(batchInput.getQuantity());
        if (batchInput.getManufacturingDate() != null) batch.setManufacturingDate(batchInput.getManufacturingDate());
        if (batchInput.getExpiryDate() != null) batch.setExpiryDate(batchInput.getExpiryDate());
        if (batchInput.getBatchId() != null && !batchInput.getBatchId().isBlank()) batch.setBatchId(batchInput.getBatchId());
        stockBatchRepository.save(batch);

        item.setStock(getActiveBatchTotal(item));
        inventoryItemRepository.save(item);

        return getInventoryItemById(itemId);
    }

    @Transactional
    public InventoryItem mergeReturnBatch(Long itemId, Long batchId) {
        InventoryItem item = findOrThrow(itemId);
        InventoryItemStockBatch returnBatch = stockBatchRepository.findById(batchId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Inventory stock batch not found"));
        if (returnBatch.getInventoryItem() == null || !itemId.equals(returnBatch.getInventoryItem().getId())) {
            throw new ResponseStatusException(NOT_FOUND, "Inventory stock batch not found for this item");
        }

        int returnQty = returnBatch.getQuantity() != null ? returnBatch.getQuantity() : 0;
        if (returnQty <= 0) {
            returnBatch.setDeleted(true);
            stockBatchRepository.save(returnBatch);
            return getInventoryItemById(itemId);
        }

        // Find primary non-return active batch for this item
        List<InventoryItemStockBatch> activeBatches = stockBatchRepository.findByInventoryItemId(itemId).stream()
                .filter(b -> !Boolean.TRUE.equals(b.getDeleted()))
                .filter(b -> !b.getId().equals(batchId))
                .filter(b -> b.getBatchId() == null || (!b.getBatchId().toUpperCase().startsWith("RETURN-") && !b.getBatchId().toUpperCase().startsWith("RETUN-")))
                .toList();

        InventoryItemStockBatch targetBatch;
        if (!activeBatches.isEmpty()) {
            targetBatch = activeBatches.get(0);
            targetBatch.setQuantity((targetBatch.getQuantity() != null ? targetBatch.getQuantity() : 0) + returnQty);
            stockBatchRepository.save(targetBatch);
        } else {
            String baseSku = (item.getSku() != null && !item.getSku().isBlank()) ? item.getSku().trim().toUpperCase() : ("SKU-" + String.format("%03d", item.getId()));
            returnBatch.setBatchId(baseSku + "-B1");
            stockBatchRepository.save(returnBatch);
            item.setStock(getActiveBatchTotal(item));
            inventoryItemRepository.save(item);
            return getInventoryItemById(itemId);
        }

        // Mark return batch as deleted/absorbed
        returnBatch.setDeleted(true);
        stockBatchRepository.save(returnBatch);

        item.setStock(getActiveBatchTotal(item));
        inventoryItemRepository.save(item);

        try {
            StockMovement movement = new StockMovement();
            movement.setItem(item.getName());
            movement.setCategory(item.getCategory() != null ? item.getCategory() : "Equipment");
            movement.setBatchNo(targetBatch.getBatchId());
            movement.setType("IN");
            movement.setQty(returnQty);
            movement.setSourceTarget((returnBatch.getBatchId() != null ? returnBatch.getBatchId() : "Returned Batch") + " -> " + targetBatch.getBatchId());
            movement.setUser(getCurrentUsername() != null ? getCurrentUsername() : "Admin");
            stockMovementRepository.save(movement);
        } catch (Exception ignored) {}

        return getInventoryItemById(itemId);
    }

    @Transactional
    public void deleteInventoryItem(Long id, String reason) {
        InventoryItem item = findOrThrow(id);
        item.setDeleted(true);
        inventoryItemRepository.save(item);

        List<InventoryItemStockBatch> batches = stockBatchRepository.findByInventoryItemId(item.getId());
        batches.forEach(b -> b.setDeleted(true));
        stockBatchRepository.saveAll(batches);

        DisposalRecord record = new DisposalRecord();
        record.setRecordType("INVENTORY_ITEM");
        record.setOriginalId(item.getId());
        record.setReferenceCode(item.getSku());
        record.setItemName(item.getName());
        record.setReason(reason != null && !reason.trim().isEmpty() ? reason : "Deleted");
        record.setDetails("Category: " + item.getCategory() + ", Supplier: " + item.getSupplier() + ", Location: " + item.getStorageLocation() + ", Stock: " + item.getStock());
        record.setDisposedAt(LocalDateTime.now());
        record.setDisposedBy(getCurrentUsername());
        disposalRecordRepository.save(record);
    }

    private InventoryItem findOrThrow(Long id) {
        return inventoryItemRepository.findById(id)
            .filter(item -> item.getDeleted() == null || !item.getDeleted())
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Inventory item not found"));
    }

    private InventoryItem getInventoryItemById(Long id) {
        InventoryItem item = findOrThrow(id);
        ensureInitialBatchExists(item);
        syncStockFromBatches(item);
        return item;
    }

    private void syncStockFromBatches(InventoryItem item) {
        List<InventoryItemStockBatch> batches = stockBatchRepository.findByInventoryItemId(item.getId()).stream()
                .filter(b -> b.getDeleted() == null || !b.getDeleted())
                .toList();
        item.setStockBatches(batches);
        item.setStock(getActiveBatchTotal(item));
    }

    private int getActiveBatchTotal(InventoryItem item) {
        List<InventoryItemStockBatch> batches = stockBatchRepository.findByInventoryItemId(item.getId());

        return batches.stream()
                .filter(batch -> batch.getDeleted() == null || !batch.getDeleted())
                .mapToInt(batch -> batch.getQuantity() != null ? batch.getQuantity() : 0)
                .sum();
    }

    private void ensureInitialBatchExists(InventoryItem item) {
        if (item.getId() == null || !stockBatchRepository.findByInventoryItemId(item.getId()).isEmpty()) {
            return;
        }

        InventoryItemStockBatch batch = new InventoryItemStockBatch();
        batch.setInventoryItem(item);
        batch.setBatchId(item.getBatchId() != null && !item.getBatchId().isBlank() ? item.getBatchId() : item.getSku() + "-B1");
        batch.setQuantity(item.getStock() != null ? item.getStock() : 0);
        batch.setManufacturingDate(LocalDate.now().toString());
        batch.setExpiryDate(item.getExpirationDate() != null ? item.getExpirationDate().toString() : "");
        batch.setDeleted(false);
        stockBatchRepository.save(batch);

        List<InventoryItemStockBatch> batches = new ArrayList<>();
        batches.add(batch);
        item.setStockBatches(batches);
    }

    private InventoryItemStockBatch createAdjustmentBatch(InventoryItem item, int quantity) {
        InventoryItemStockBatch batch = new InventoryItemStockBatch();
        batch.setInventoryItem(item);
        batch.setBatchId(getNextBatchId(item));
        batch.setQuantity(quantity);
        batch.setManufacturingDate(LocalDate.now().toString());
        batch.setExpiryDate(item.getExpirationDate() != null ? item.getExpirationDate().toString() : "");
        batch.setDeleted(false);
        return stockBatchRepository.save(batch);
    }

    private void deductFromBatches(InventoryItem item, int quantityToDeduct) {
        int remaining = quantityToDeduct;
        List<InventoryItemStockBatch> batches = stockBatchRepository.findByInventoryItemId(item.getId()).stream()
                .filter(batch -> batch.getDeleted() == null || !batch.getDeleted())
                .filter(batch -> batch.getQuantity() != null && batch.getQuantity() > 0)
                .toList();

        for (InventoryItemStockBatch batch : batches) {
            if (remaining <= 0) break;
            int currentQty = batch.getQuantity();
            int deducted = Math.min(currentQty, remaining);
            batch.setQuantity(currentQty - deducted);
            stockBatchRepository.save(batch);
            remaining -= deducted;
        }
    }

    private String getNextBatchId(InventoryItem item) {
        String sku = item.getSku() != null && !item.getSku().isBlank() ? item.getSku() : "ITEM-" + item.getId();
        int maxBatchNum = stockBatchRepository.findByInventoryItemId(item.getId()).stream()
                .map(InventoryItemStockBatch::getBatchId)
                .filter(batchId -> batchId != null && batchId.startsWith(sku + "-B"))
                .map(batchId -> batchId.substring((sku + "-B").length()))
                .mapToInt(value -> {
                    try {
                        return Integer.parseInt(value);
                    } catch (NumberFormatException ignored) {
                        return 0;
                    }
                })
                .max()
                .orElse(0);

        return sku + "-B" + (maxBatchNum + 1);
    }

    private void recordInventoryStockMovement(InventoryItem item, Integer quantity, String type, String sourceTarget, String user) {
        int qty = quantity != null ? Math.abs(quantity) : 0;
        if (qty <= 0) {
            return;
        }

        StockMovement movement = new StockMovement();
        movement.setItem(item.getName());
        movement.setCategory(item.getCategory() != null ? item.getCategory() : "General");
        movement.setBatchNo(item.getBatchId());
        movement.setType(type);
        movement.setQty("OUT".equalsIgnoreCase(type) ? -qty : qty);
        movement.setSourceTarget(sourceTarget);
        movement.setUser(user);
        stockMovementRepository.save(movement);
    }
}
