package com.hms.Backend.admin.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.admin.model.AdminInventoryMedicine;
import com.hms.Backend.admin.model.AdminInventoryMedicineStock;
import com.hms.Backend.admin.model.Asset;
import com.hms.Backend.admin.model.BloodUnit;
import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.model.InventoryItem;
import com.hms.Backend.admin.model.InventoryItemStockBatch;
import com.hms.Backend.admin.model.StockMovement;
import com.hms.Backend.admin.repository.AdminInventoryMedicineRepository;
import com.hms.Backend.admin.repository.AdminInventoryMedicineStockRepository;
import com.hms.Backend.admin.repository.AssetRepository;
import com.hms.Backend.admin.repository.BloodUnitRepository;
import com.hms.Backend.admin.repository.DisposalRecordRepository;
import com.hms.Backend.admin.repository.InventoryItemRepository;
import com.hms.Backend.admin.repository.InventoryItemStockBatchRepository;
import com.hms.Backend.admin.repository.StockMovementRepository;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class DisposalRecordService {

    @Autowired
    private DisposalRecordRepository disposalRecordRepository;

    @Autowired
    private InventoryItemRepository inventoryItemRepository;

    @Autowired
    private InventoryItemStockBatchRepository stockBatchRepository;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private MedicineStockRepository medicineStockRepository;

    @Autowired
    private AdminInventoryMedicineRepository adminMedRepository;

    @Autowired
    private AdminInventoryMedicineStockRepository adminStockRepository;

    @Autowired
    private AssetRepository assetRepository;

    @Autowired
    private BloodUnitRepository bloodUnitRepository;

    @Autowired
    private StockMovementRepository stockMovementRepository;

    @Transactional(readOnly = true)
    public List<DisposalRecord> getAllDisposalRecords() {
        return disposalRecordRepository.findAllByOrderByDisposedAtDesc();
    }

    @Transactional
    public DisposalRecord saveDisposalRecord(DisposalRecord record) {
        return disposalRecordRepository.save(record);
    }

    @Transactional
    public void deleteDisposalRecord(Long id) {
        DisposalRecord record = disposalRecordRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Disposal record not found"));
        disposalRecordRepository.delete(record);
    }

    @Transactional
    public void restockDisposalRecord(Long id) {
        DisposalRecord record = disposalRecordRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Disposal record not found"));

        String type = record.getRecordType() != null ? record.getRecordType().toUpperCase().trim() : "";
        Long originalId = record.getOriginalId();
        String refCode = record.getReferenceCode() != null ? record.getReferenceCode().trim() : "";
        String cleanName = cleanItemName(record.getItemName());
        String details = record.getDetails() != null ? record.getDetails() : "";

        if ("STOCK_BATCH".equals(type)) {
            boolean batchHandled = false;

            boolean isPharmacyMedicineBatch = details.contains("Vendor Batch ID:") || (details.contains("Medicine ID:") && !details.contains("Item ID:"));
            boolean isItemBatch = details.contains("Item ID:");

            // Priority 1: If details explicitly indicate Pharmacy Medicine or if matched in MedicineStock
            if (isPharmacyMedicineBatch || !isItemBatch) {
                // Try Pharmacist MedicineStock by originalId + verification
                if (originalId != null) {
                    Optional<MedicineStock> medStockOpt = medicineStockRepository.findById(originalId);
                    if (medStockOpt.isPresent() && isMatchingPharmacyMedStock(medStockOpt.get(), refCode, cleanName)) {
                        MedicineStock mStock = medStockOpt.get();
                        mStock.setDeleted(false);
                        medicineStockRepository.save(mStock);
                        if (mStock.getMedicine() != null) {
                            mStock.getMedicine().setDeleted(false);
                            medicineRepository.save(mStock.getMedicine());
                            recordStockMovement(
                                    mStock.getMedicine().getName(),
                                    "Medicine",
                                    mStock.getVendorBatchId(),
                                    "IN",
                                    mStock.getQuantity() != null ? mStock.getQuantity() : 0,
                                    "Restocked from Disposal Ledger"
                            );
                        }
                        batchHandled = true;
                    }
                }

                // Try AdminInventoryMedicineStock by originalId + verification
                if (!batchHandled && originalId != null) {
                    Optional<AdminInventoryMedicineStock> adminBatchOpt = adminStockRepository.findById(originalId);
                    if (adminBatchOpt.isPresent() && isMatchingAdminMedStock(adminBatchOpt.get(), refCode, cleanName)) {
                        AdminInventoryMedicineStock batch = adminBatchOpt.get();
                        batch.setDeleted(false);
                        adminStockRepository.save(batch);

                        AdminInventoryMedicine med = batch.getAdminMedicine();
                        if (med != null) {
                            med.setDeleted(false);
                            syncAdminMedicineStock(med);
                            recordStockMovement(
                                    med.getName(),
                                    "Medicine",
                                    batch.getBatchId(),
                                    "IN",
                                    batch.getQuantity() != null ? batch.getQuantity() : 0,
                                    "Restocked from Disposal Ledger"
                            );
                        }
                        batchHandled = true;
                    }
                }

                // Fallback by batch reference code for Pharmacist MedicineStock
                if (!batchHandled && !refCode.isEmpty()) {
                    List<MedicineStock> medBatches = medicineStockRepository.findByVendorBatchId(refCode);
                    if (!medBatches.isEmpty()) {
                        for (MedicineStock mStock : medBatches) {
                            mStock.setDeleted(false);
                            medicineStockRepository.save(mStock);
                            if (mStock.getMedicine() != null) {
                                mStock.getMedicine().setDeleted(false);
                                medicineRepository.save(mStock.getMedicine());
                            }
                        }
                        batchHandled = true;
                    }
                }

                // Fallback by batch reference code for AdminInventoryMedicineStock
                if (!batchHandled && !refCode.isEmpty()) {
                    List<AdminInventoryMedicineStock> adminBatches = adminStockRepository.findByBatchId(refCode);
                    if (!adminBatches.isEmpty()) {
                        for (AdminInventoryMedicineStock batch : adminBatches) {
                            batch.setDeleted(false);
                            adminStockRepository.save(batch);
                            if (batch.getAdminMedicine() != null) {
                                batch.getAdminMedicine().setDeleted(false);
                                syncAdminMedicineStock(batch.getAdminMedicine());
                            }
                        }
                        batchHandled = true;
                    }
                }
            }

            // Priority 2: InventoryItemStockBatch (Equipment / Consumables)
            if (!batchHandled) {
                // Try InventoryItemStockBatch by originalId + verification
                if (originalId != null) {
                    Optional<InventoryItemStockBatch> itemBatchOpt = stockBatchRepository.findById(originalId);
                    if (itemBatchOpt.isPresent() && (isItemBatch || isMatchingItemBatch(itemBatchOpt.get(), refCode, cleanName))) {
                        InventoryItemStockBatch batch = itemBatchOpt.get();
                        batch.setDeleted(false);
                        stockBatchRepository.save(batch);

                        InventoryItem item = batch.getInventoryItem();
                        if (item != null) {
                            item.setDeleted(false);
                            syncInventoryItemBatches(item);
                            recordStockMovement(
                                    item.getName(),
                                    item.getCategory() != null ? item.getCategory() : "Equipment",
                                    batch.getBatchId(),
                                    "IN",
                                    batch.getQuantity() != null ? batch.getQuantity() : 0,
                                    "Restocked from Disposal Ledger"
                            );
                        }
                        batchHandled = true;
                    }
                }

                // Fallback: Try InventoryItemStockBatch by batchId
                if (!batchHandled && !refCode.isEmpty()) {
                    List<InventoryItemStockBatch> batches = stockBatchRepository.findByBatchId(refCode);
                    if (!batches.isEmpty()) {
                        for (InventoryItemStockBatch batch : batches) {
                            batch.setDeleted(false);
                            stockBatchRepository.save(batch);
                            if (batch.getInventoryItem() != null) {
                                batch.getInventoryItem().setDeleted(false);
                                syncInventoryItemBatches(batch.getInventoryItem());
                            }
                        }
                        batchHandled = true;
                    }
                }
            }
        } else if ("MEDICINE".equals(type)) {
            boolean medHandled = false;

            // 1. Try Pharmacist Medicine by originalId + verification
            if (originalId != null) {
                Optional<Medicine> medOpt = medicineRepository.findById(originalId);
                if (medOpt.isPresent() && (cleanName.isEmpty() || medOpt.get().getName().equalsIgnoreCase(cleanName) || (refCode.equalsIgnoreCase(medOpt.get().getSku())))) {
                    Medicine med = medOpt.get();
                    med.setDeleted(false);
                    medicineRepository.save(med);
                    List<MedicineStock> medBatches = medicineStockRepository.findByMedicineId(med.getId());
                    medBatches.forEach(b -> b.setDeleted(false));
                    medicineStockRepository.saveAll(medBatches);
                    medHandled = true;
                }
            }

            // 2. Try AdminInventoryMedicine by originalId + verification
            if (!medHandled && originalId != null) {
                Optional<AdminInventoryMedicine> adminMedOpt = adminMedRepository.findById(originalId);
                if (adminMedOpt.isPresent() && (cleanName.isEmpty() || adminMedOpt.get().getName().equalsIgnoreCase(cleanName) || (refCode.equalsIgnoreCase(adminMedOpt.get().getSku())))) {
                    AdminInventoryMedicine adminMed = adminMedOpt.get();
                    adminMed.setDeleted(false);
                    List<AdminInventoryMedicineStock> batches = adminStockRepository.findByAdminMedicineId(adminMed.getId());
                    batches.forEach(b -> b.setDeleted(false));
                    adminStockRepository.saveAll(batches);
                    if (batches.isEmpty()) {
                        int qty = extractQuantityFromDetails(record.getDetails(), 100);
                        AdminInventoryMedicineStock newBatch = new AdminInventoryMedicineStock();
                        newBatch.setAdminMedicine(adminMed);
                        newBatch.setBatchId((adminMed.getSku() != null ? adminMed.getSku() : "MED") + "-RESTORED");
                        newBatch.setQuantity(qty > 0 ? qty : 100);
                        newBatch.setManufacturingDate(java.time.LocalDate.now().toString());
                        newBatch.setExpiryDate(java.time.LocalDate.now().plusYears(1).toString());
                        newBatch.setDeleted(false);
                        adminStockRepository.save(newBatch);
                    }
                    syncAdminMedicineStock(adminMed);
                    medHandled = true;
                }
            }

            // 3. Try Pharmacist Medicine by SKU
            if (!medHandled && !refCode.isEmpty()) {
                Optional<Medicine> medOpt = medicineRepository.findBySku(refCode);
                if (medOpt.isPresent()) {
                    Medicine med = medOpt.get();
                    med.setDeleted(false);
                    medicineRepository.save(med);
                    List<MedicineStock> medBatches = medicineStockRepository.findByMedicineId(med.getId());
                    medBatches.forEach(b -> b.setDeleted(false));
                    medicineStockRepository.saveAll(medBatches);
                    medHandled = true;
                }
            }

            // 4. Try AdminInventoryMedicine by SKU
            if (!medHandled && !refCode.isEmpty()) {
                Optional<AdminInventoryMedicine> adminMedOpt = adminMedRepository.findBySku(refCode);
                if (adminMedOpt.isPresent()) {
                    AdminInventoryMedicine adminMed = adminMedOpt.get();
                    adminMed.setDeleted(false);
                    List<AdminInventoryMedicineStock> batches = adminStockRepository.findByAdminMedicineId(adminMed.getId());
                    batches.forEach(b -> b.setDeleted(false));
                    adminStockRepository.saveAll(batches);
                    syncAdminMedicineStock(adminMed);
                    medHandled = true;
                }
            }

            // 5. Try by Clean Name
            if (!medHandled && !cleanName.isEmpty()) {
                Optional<Medicine> medOpt = medicineRepository.findByNameIgnoreCase(cleanName);
                if (medOpt.isPresent()) {
                    Medicine med = medOpt.get();
                    med.setDeleted(false);
                    medicineRepository.save(med);
                    List<MedicineStock> medBatches = medicineStockRepository.findByMedicineId(med.getId());
                    medBatches.forEach(b -> b.setDeleted(false));
                    medicineStockRepository.saveAll(medBatches);
                    medHandled = true;
                }
                Optional<AdminInventoryMedicine> adminMedOpt = adminMedRepository.findByNameIgnoreCase(cleanName);
                if (adminMedOpt.isPresent()) {
                    AdminInventoryMedicine adminMed = adminMedOpt.get();
                    adminMed.setDeleted(false);
                    List<AdminInventoryMedicineStock> batches = adminStockRepository.findByAdminMedicineId(adminMed.getId());
                    batches.forEach(b -> b.setDeleted(false));
                    adminStockRepository.saveAll(batches);
                    syncAdminMedicineStock(adminMed);
                    medHandled = true;
                }
            }
        } else if ("INVENTORY_ITEM".equals(type)) {
            boolean itemHandled = false;
            if (originalId != null) {
                Optional<InventoryItem> itemOpt = inventoryItemRepository.findById(originalId);
                if (itemOpt.isPresent() && (cleanName.isEmpty() || itemOpt.get().getName().equalsIgnoreCase(cleanName) || (refCode.equalsIgnoreCase(itemOpt.get().getSku())))) {
                    InventoryItem item = itemOpt.get();
                    item.setDeleted(false);
                    List<InventoryItemStockBatch> batches = stockBatchRepository.findByInventoryItemId(item.getId());
                    batches.forEach(b -> b.setDeleted(false));
                    stockBatchRepository.saveAll(batches);
                    if (batches.isEmpty()) {
                        int qty = extractQuantityFromDetails(record.getDetails(), 10);
                        InventoryItemStockBatch newBatch = new InventoryItemStockBatch();
                        newBatch.setInventoryItem(item);
                        newBatch.setBatchId((item.getSku() != null ? item.getSku() : "ITEM") + "-RESTORED");
                        newBatch.setQuantity(qty > 0 ? qty : 10);
                        newBatch.setManufacturingDate(java.time.LocalDate.now().toString());
                        newBatch.setExpiryDate(java.time.LocalDate.now().plusYears(1).toString());
                        newBatch.setDeleted(false);
                        stockBatchRepository.save(newBatch);
                    }
                    syncInventoryItemBatches(item);
                    itemHandled = true;
                }
            }
            if (!itemHandled && !refCode.isEmpty()) {
                Optional<InventoryItem> itemOpt = inventoryItemRepository.findBySku(refCode);
                if (itemOpt.isPresent()) {
                    InventoryItem item = itemOpt.get();
                    item.setDeleted(false);
                    List<InventoryItemStockBatch> batches = stockBatchRepository.findByInventoryItemId(item.getId());
                    batches.forEach(b -> b.setDeleted(false));
                    stockBatchRepository.saveAll(batches);
                    syncInventoryItemBatches(item);
                    itemHandled = true;
                }
            }
            if (!itemHandled && !cleanName.isEmpty()) {
                Optional<InventoryItem> itemOpt = inventoryItemRepository.findByNameIgnoreCase(cleanName);
                if (itemOpt.isPresent()) {
                    InventoryItem item = itemOpt.get();
                    item.setDeleted(false);
                    List<InventoryItemStockBatch> batches = stockBatchRepository.findByInventoryItemId(item.getId());
                    batches.forEach(b -> b.setDeleted(false));
                    stockBatchRepository.saveAll(batches);
                    syncInventoryItemBatches(item);
                    itemHandled = true;
                }
            }
        } else if ("ASSET".equals(type)) {
            boolean assetHandled = false;
            if (originalId != null) {
                Optional<Asset> assetOpt = assetRepository.findById(originalId);
                if (assetOpt.isPresent() && (cleanName.isEmpty() || assetOpt.get().getName().equalsIgnoreCase(cleanName) || (refCode.equalsIgnoreCase(assetOpt.get().getAssetId())))) {
                    Asset asset = assetOpt.get();
                    asset.setDeleted(false);
                    assetRepository.save(asset);
                    assetHandled = true;
                }
            }
            if (!assetHandled && !refCode.isEmpty()) {
                Optional<Asset> assetOpt = assetRepository.findByAssetId(refCode);
                if (assetOpt.isPresent()) {
                    Asset asset = assetOpt.get();
                    asset.setDeleted(false);
                    assetRepository.save(asset);
                    assetHandled = true;
                }
            }
            if (!assetHandled && !cleanName.isEmpty()) {
                Optional<Asset> assetOpt = assetRepository.findByNameIgnoreCase(cleanName);
                if (assetOpt.isPresent()) {
                    Asset asset = assetOpt.get();
                    asset.setDeleted(false);
                    assetRepository.save(asset);
                    assetHandled = true;
                }
            }
        } else if ("BLOOD_UNIT".equals(type)) {
            boolean bloodHandled = false;
            if (originalId != null) {
                Optional<BloodUnit> bloodOpt = bloodUnitRepository.findById(originalId);
                if (bloodOpt.isPresent() && (refCode.isEmpty() || refCode.equalsIgnoreCase(bloodOpt.get().getUnitId()))) {
                    BloodUnit unit = bloodOpt.get();
                    unit.setDeleted(false);
                    unit.setStatus("Available");
                    bloodUnitRepository.save(unit);
                    bloodHandled = true;
                }
            }
            if (!bloodHandled && !refCode.isEmpty()) {
                Optional<BloodUnit> bloodOpt = bloodUnitRepository.findByUnitId(refCode);
                if (bloodOpt.isPresent()) {
                    BloodUnit unit = bloodOpt.get();
                    unit.setDeleted(false);
                    unit.setStatus("Available");
                    bloodUnitRepository.save(unit);
                }
            }
        }

        // Delete disposal record upon restock
        disposalRecordRepository.delete(record);
    }

    private boolean isMatchingItemBatch(InventoryItemStockBatch batch, String refCode, String cleanName) {
        if (batch == null) return false;
        boolean codeMatches = !refCode.isEmpty() && batch.getBatchId() != null && batch.getBatchId().equalsIgnoreCase(refCode);
        boolean nameMatches = !cleanName.isEmpty() && batch.getInventoryItem() != null && batch.getInventoryItem().getName() != null && batch.getInventoryItem().getName().equalsIgnoreCase(cleanName);
        return codeMatches || nameMatches;
    }

    private boolean isMatchingAdminMedStock(AdminInventoryMedicineStock batch, String refCode, String cleanName) {
        if (batch == null) return false;
        boolean codeMatches = !refCode.isEmpty() && batch.getBatchId() != null && batch.getBatchId().equalsIgnoreCase(refCode);
        boolean nameMatches = !cleanName.isEmpty() && batch.getAdminMedicine() != null && batch.getAdminMedicine().getName() != null && batch.getAdminMedicine().getName().equalsIgnoreCase(cleanName);
        return codeMatches || nameMatches;
    }

    private boolean isMatchingPharmacyMedStock(MedicineStock batch, String refCode, String cleanName) {
        if (batch == null) return false;
        boolean codeMatches = !refCode.isEmpty() && batch.getVendorBatchId() != null && batch.getVendorBatchId().equalsIgnoreCase(refCode);
        boolean nameMatches = !cleanName.isEmpty() && batch.getMedicine() != null && batch.getMedicine().getName() != null && batch.getMedicine().getName().equalsIgnoreCase(cleanName);
        return codeMatches || nameMatches;
    }

    private void syncInventoryItemBatches(InventoryItem item) {
        List<InventoryItemStockBatch> activeBatches = stockBatchRepository.findByInventoryItemId(item.getId());
        int totalStock = activeBatches.stream()
                .filter(b -> b.getDeleted() == null || !b.getDeleted())
                .mapToInt(b -> b.getQuantity() != null ? b.getQuantity() : 0)
                .sum();
        item.setStock(totalStock);
        inventoryItemRepository.save(item);
    }

    private void syncAdminMedicineStock(AdminInventoryMedicine med) {
        List<AdminInventoryMedicineStock> activeBatches = adminStockRepository.findByAdminMedicineId(med.getId());
        int totalStock = activeBatches.stream()
                .filter(b -> b.getDeleted() == null || !b.getDeleted())
                .mapToInt(b -> b.getQuantity() != null ? b.getQuantity() : 0)
                .sum();
        med.setStock(totalStock);
        adminMedRepository.save(med);
    }

    private String cleanItemName(String raw) {
        if (raw == null) return "";
        int parenIdx = raw.indexOf(" (");
        return parenIdx != -1 ? raw.substring(0, parenIdx).trim() : raw.trim();
    }

    private int extractQuantityFromDetails(String details, int fallback) {
        if (details == null || details.isEmpty()) return fallback;
        try {
            int qIdx = details.indexOf("Quantity: ");
            if (qIdx != -1) {
                int start = qIdx + 10;
                int commaIdx = details.indexOf(",", start);
                String qStr = commaIdx != -1 ? details.substring(start, commaIdx).trim() : details.substring(start).trim();
                return Integer.parseInt(qStr);
            }
        } catch (Exception ignored) {}
        return fallback;
    }

    private void recordStockMovement(String item, String category, String batchNo, String type, int qty, String sourceTarget) {
        try {
            StockMovement movement = new StockMovement();
            movement.setItem(item);
            movement.setCategory(category != null ? category : "General");
            movement.setBatchNo(batchNo != null ? batchNo : "N/A");
            movement.setType(type);
            movement.setQty(qty);
            movement.setSourceTarget(sourceTarget);
            movement.setUser(getCurrentUsername());
            movement.setDateTime(LocalDateTime.now());
            stockMovementRepository.save(movement);
        } catch (Exception ignored) {}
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
}
