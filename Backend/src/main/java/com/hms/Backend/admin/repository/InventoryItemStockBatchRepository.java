package com.hms.Backend.admin.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.hms.Backend.admin.model.InventoryItemStockBatch;

@Repository
public interface InventoryItemStockBatchRepository extends JpaRepository<InventoryItemStockBatch, Long> {
    List<InventoryItemStockBatch> findByInventoryItemId(Long inventoryItemId);
    List<InventoryItemStockBatch> findByBatchId(String batchId);
}
