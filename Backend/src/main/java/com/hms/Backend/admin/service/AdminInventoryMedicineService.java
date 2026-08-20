package com.hms.Backend.admin.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.admin.model.AdminInventoryMedicine;
import com.hms.Backend.admin.model.AdminInventoryMedicineStock;
import com.hms.Backend.admin.model.StockMovement;
import com.hms.Backend.admin.repository.AdminInventoryMedicineRepository;
import com.hms.Backend.admin.repository.AdminInventoryMedicineStockRepository;
import com.hms.Backend.admin.repository.StockMovementRepository;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;

import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.repository.DisposalRecordRepository;
import org.springframework.security.core.context.SecurityContextHolder;

@Service
@Transactional
public class AdminInventoryMedicineService {

    @Autowired
    private AdminInventoryMedicineRepository adminMedRepository;

    @Autowired
    private AdminInventoryMedicineStockRepository adminStockRepository;

    @Autowired
    private MedicineRepository pharmacyMedicineRepository;

    @Autowired
    private MedicineStockRepository pharmacyStockRepository;

    @Autowired
    private StockMovementRepository stockMovementRepository;

    @Autowired
    private DisposalRecordRepository disposalRecordRepository;

    private String getCurrentUsername() {
        try {
            var auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated()) {
                return auth.getName();
            }
        } catch (Exception ignored) {}
        return "Admin";
    }

    public List<AdminInventoryMedicine> getAllMedicines() {
        List<AdminInventoryMedicine> list = adminMedRepository.findAll().stream()
                .filter(m -> m.getDeleted() == null || !m.getDeleted())
                .toList();

        // Calculate active total stock dynamically across batches if batches exist
        for (AdminInventoryMedicine med : list) {
            if (med.getStockBatches() != null && !med.getStockBatches().isEmpty()) {
                int total = med.getStockBatches().stream()
                        .filter(b -> b.getDeleted() == null || !b.getDeleted())
                        .mapToInt(b -> b.getQuantity() != null ? b.getQuantity() : 0)
                        .sum();
                med.setStock(total);
            }
        }
        return list;
    }

    public Optional<AdminInventoryMedicine> getMedicineById(Long id) {
        Optional<AdminInventoryMedicine> opt = adminMedRepository.findById(id);
        opt.ifPresent(med -> {
            if (med.getStockBatches() != null && !med.getStockBatches().isEmpty()) {
                int total = med.getStockBatches().stream()
                        .filter(b -> b.getDeleted() == null || !b.getDeleted())
                        .mapToInt(b -> b.getQuantity() != null ? b.getQuantity() : 0)
                        .sum();
                med.setStock(total);
            }
        });
        return opt;
    }

    public AdminInventoryMedicine createMedicine(AdminInventoryMedicine med) {
        if (med.getSupplier() == null || med.getSupplier().trim().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Supplier is required."
            );
        }
        if (med.getPrice() != null && med.getContractPrice() != null
                && med.getContractPrice().compareTo(med.getPrice()) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Contract price cannot exceed the selling price."
            );
        }

        med.setId(null); // Force creation of a brand new database record with unique auto-generated ID
        if (med.getSku() == null || med.getSku().trim().isEmpty() || adminMedRepository.findBySku(med.getSku().trim()).isPresent()) {
            List<AdminInventoryMedicine> all = adminMedRepository.findAll();
            long maxNum = 0;
            final String SKU_PREFIX = "SKU-MED-";
            for (AdminInventoryMedicine m : all) {
                // Skip soft-deleted records — they should not influence the next SKU number
                if (m.getDeleted() != null && m.getDeleted()) continue;
                if (m.getSku() != null && m.getSku().startsWith(SKU_PREFIX)) {
                    String suffix = m.getSku().substring(SKU_PREFIX.length());
                    try {
                        long n = Long.parseLong(suffix);
                        if (n > maxNum) maxNum = n;
                    } catch (Exception ignored) {}
                }
            }
            long nextNum = maxNum + 1;
            String generatedSku = SKU_PREFIX + nextNum;
            // Only conflict-check against non-deleted active records
            // Use a final copy inside the loop since generatedSku is mutated (lambda requires effectively final)
            boolean skuTaken = true;
            while (skuTaken) {
                final String skuToCheck = generatedSku;
                skuTaken = adminMedRepository.findAll().stream()
                        .anyMatch(m -> (m.getDeleted() == null || !m.getDeleted())
                                && skuToCheck.equals(m.getSku()));
                if (skuTaken) {
                    nextNum++;
                    generatedSku = SKU_PREFIX + nextNum;
                }
            }
            med.setSku(generatedSku);
        } else {
            med.setSku(med.getSku().trim());
        }
        med.setDeleted(false);
        AdminInventoryMedicine saved = adminMedRepository.save(med);

        // Create initial stock batch entry in admin_inventory_medicine_stock table
        String initialBatchId = saved.getSku() + "-B1";
        saved.setBatchId(initialBatchId);
        saved = adminMedRepository.save(saved);

        AdminInventoryMedicineStock batch = new AdminInventoryMedicineStock();
        batch.setAdminMedicine(saved);
        batch.setBatchId(initialBatchId);
        batch.setQuantity(saved.getStock() != null ? saved.getStock() : 0);
        batch.setManufacturingDate(LocalDate.now().toString());
        batch.setExpiryDate(saved.getExpirationDate() != null ? saved.getExpirationDate().toString() : LocalDate.now().plusYears(1).toString());
        batch.setDeleted(false);
        adminStockRepository.save(batch);

        recordMedicineStockMovement(
                saved,
                initialBatchId,
                saved.getStock() != null ? saved.getStock() : 0,
                "IN",
                "Admin Inventory Registration",
                "Admin (Medicine Registration)"
        );

        return saved;
    }

    public AdminInventoryMedicine addStockBatch(Long medId, AdminInventoryMedicineStock batchInput) {
        AdminInventoryMedicine med = adminMedRepository.findById(medId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin Medicine not found"));

        int nextBatchNum = 1;
        if (med.getStockBatches() != null) {
            nextBatchNum = med.getStockBatches().size() + 1;
        }
        String autoBatchId = med.getSku() + "-B" + nextBatchNum;

        AdminInventoryMedicineStock batch = new AdminInventoryMedicineStock();
        batch.setAdminMedicine(med);
        batch.setBatchId(batchInput.getBatchId() != null && !batchInput.getBatchId().isBlank() ? batchInput.getBatchId() : autoBatchId);
        batch.setQuantity(batchInput.getQuantity() != null ? batchInput.getQuantity() : 0);
        batch.setManufacturingDate(batchInput.getManufacturingDate() != null ? batchInput.getManufacturingDate() : LocalDate.now().toString());
        batch.setExpiryDate(batchInput.getExpiryDate() != null ? batchInput.getExpiryDate() : LocalDate.now().plusYears(1).toString());
        batch.setDeleted(false);
        adminStockRepository.save(batch);

        int newTotal = (med.getStock() != null ? med.getStock() : 0) + batch.getQuantity();
        med.setStock(newTotal);
        adminMedRepository.save(med);

        recordMedicineStockMovement(
                med,
                batch.getBatchId(),
                batch.getQuantity() != null ? batch.getQuantity() : 0,
                "IN",
                "Admin Inventory Restock",
                "Admin (Stock Batch)"
        );

        return getMedicineById(medId).orElse(med);
    }

    private void recordMedicineStockMovement(AdminInventoryMedicine med, String batchId, Integer quantity, String type, String sourceTarget, String user) {
        int qty = quantity != null ? Math.abs(quantity) : 0;
        if (qty <= 0) {
            return;
        }

        StockMovement movement = new StockMovement();
        movement.setDateTime(LocalDateTime.now());
        movement.setItem(med.getName());
        movement.setCategory("Medicines");
        movement.setBatchNo(batchId != null && !batchId.isBlank() ? batchId : med.getBatchId());
        movement.setType(type);
        movement.setQty("OUT".equalsIgnoreCase(type) ? -qty : qty);
        movement.setSourceTarget(sourceTarget);
        movement.setUser(user);
        stockMovementRepository.save(movement);
    }

    public AdminInventoryMedicine updateMedicine(Long id, AdminInventoryMedicine details) {
        AdminInventoryMedicine existing = adminMedRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin Medicine not found"));

        BigDecimal targetPrice = details.getPrice() != null ? details.getPrice() : existing.getPrice();
        BigDecimal targetContractPrice = details.getContractPrice() != null ? details.getContractPrice() : existing.getContractPrice();
        if (targetPrice != null && targetContractPrice != null && targetContractPrice.compareTo(targetPrice) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Contract price cannot exceed the selling price."
            );
        }

        if (details.getName() != null) existing.setName(details.getName());
        if (details.getSku() != null) existing.setSku(details.getSku());
        if (details.getGroup() != null) existing.setGroup(details.getGroup());
        if (details.getManufacturer() != null) existing.setManufacturer(details.getManufacturer());
        if (details.getDosageForm() != null) existing.setDosageForm(details.getDosageForm());
        if (details.getStrength() != null) existing.setStrength(details.getStrength());
        if (details.getPrice() != null) existing.setPrice(details.getPrice());
        if (details.getContractPrice() != null) existing.setContractPrice(details.getContractPrice());
        if (details.getStock() != null) existing.setStock(details.getStock());
        if (details.getUnit() != null) existing.setUnit(details.getUnit());
        if (details.getBatchId() != null) existing.setBatchId(details.getBatchId());
        if (details.getStorageLocation() != null) existing.setStorageLocation(details.getStorageLocation());
        if (details.getExpirationDate() != null) existing.setExpirationDate(details.getExpirationDate());
        if (details.getSupplier() != null) existing.setSupplier(details.getSupplier());
        if (details.getRefrigerated() != null) existing.setRefrigerated(details.getRefrigerated());
        if (details.getControlled() != null) existing.setControlled(details.getControlled());
        if (details.getFlammable() != null) existing.setFlammable(details.getFlammable());
        if (details.getHowToUse() != null) existing.setHowToUse(details.getHowToUse());
        if (details.getSideEffects() != null) existing.setSideEffects(details.getSideEffects());

        return adminMedRepository.save(existing);
    }

    public void deleteMedicine(Long id, String reason) {
        AdminInventoryMedicine existing = adminMedRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin Medicine not found"));
        existing.setDeleted(true);
        adminMedRepository.save(existing);

        DisposalRecord record = new DisposalRecord();
        record.setRecordType("MEDICINE");
        record.setOriginalId(existing.getId());
        record.setReferenceCode(existing.getSku());
        record.setItemName(existing.getName());
        record.setReason(reason != null && !reason.trim().isEmpty() ? reason : "Deleted");
        record.setDetails("Group: " + existing.getGroup() + ", Supplier: " + existing.getSupplier() + ", DosageForm: " + existing.getDosageForm() + ", Strength: " + existing.getStrength() + ", Price: " + existing.getPrice());
        record.setDisposedAt(LocalDateTime.now());
        record.setDisposedBy(getCurrentUsername());
        disposalRecordRepository.save(record);
    }

    public AdminInventoryMedicine deleteStockBatch(Long medId, Long batchId, String reason) {
        AdminInventoryMedicine med = adminMedRepository.findById(medId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin Medicine not found"));
        AdminInventoryMedicineStock batch = adminStockRepository.findById(batchId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock Batch not found"));
        batch.setDeleted(true);
        adminStockRepository.save(batch);

        DisposalRecord record = new DisposalRecord();
        record.setRecordType("STOCK_BATCH");
        record.setOriginalId(batch.getId());
        record.setReferenceCode(batch.getBatchId());
        record.setItemName(med.getName() + " (Batch " + batch.getBatchId() + ")");
        record.setReason(reason != null && !reason.trim().isEmpty() ? reason : "Deleted");
        record.setDetails("Medicine ID: " + medId + ", Batch ID: " + batch.getBatchId() + ", Quantity: " + batch.getQuantity() + ", Expiry: " + batch.getExpiryDate());
        record.setDisposedAt(LocalDateTime.now());
        record.setDisposedBy(getCurrentUsername());
        disposalRecordRepository.save(record);

        return getMedicineById(medId).orElse(med);
    }

    public AdminInventoryMedicine transferStockToPharmacy(Long adminMedId, Integer transferQty) {
        return transferStockToPharmacy(adminMedId, transferQty, "Admin (Stock Transfer)");
    }

    public AdminInventoryMedicine transferStockToPharmacy(Long adminMedId, Integer transferQty, String user) {
        AdminInventoryMedicine adminMed = adminMedRepository.findById(adminMedId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin Medicine not found"));

        if (transferQty == null || transferQty <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid transfer quantity");
        }

        int currentTotal = adminMed.getStock() != null ? adminMed.getStock() : 0;
        if (currentTotal < transferQty) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient admin stock");
        }

        // Helper structure to track multi-batch FIFO fulfillment chunks
        class TransferChunk {
            String batchId;
            int qty;
            String mfgDate;
            String expDate;
            TransferChunk(String b, int q, String m, String e) {
                this.batchId = b; this.qty = q; this.mfgDate = m; this.expDate = e;
            }
        }
        List<TransferChunk> chunks = new ArrayList<>();

        int remainingToDeduct = transferQty;
        if (adminMed.getStockBatches() != null && !adminMed.getStockBatches().isEmpty()) {
            for (AdminInventoryMedicineStock batch : adminMed.getStockBatches()) {
                if (batch.getDeleted() != null && batch.getDeleted()) continue;
                int bQty = batch.getQuantity() != null ? batch.getQuantity() : 0;
                if (bQty <= 0) continue;

                int allocated = Math.min(bQty, remainingToDeduct);
                batch.setQuantity(bQty - allocated);
                adminStockRepository.save(batch);

                String bId = batch.getBatchId() != null ? batch.getBatchId() : (adminMed.getBatchId() != null ? adminMed.getBatchId() : adminMed.getSku() + "-B1");
                String mfg = batch.getManufacturingDate() != null ? batch.getManufacturingDate() : LocalDate.now().toString();
                String exp = batch.getExpiryDate() != null ? batch.getExpiryDate() : (adminMed.getExpirationDate() != null ? adminMed.getExpirationDate().toString() : LocalDate.now().plusYears(1).toString());

                chunks.add(new TransferChunk(bId, allocated, mfg, exp));

                remainingToDeduct -= allocated;
                if (remainingToDeduct <= 0) break;
            }
        }

        if (remainingToDeduct > 0) {
            String bId = adminMed.getBatchId() != null ? adminMed.getBatchId() : adminMed.getSku() + "-B1";
            String mfg = LocalDate.now().toString();
            String exp = adminMed.getExpirationDate() != null ? adminMed.getExpirationDate().toString() : LocalDate.now().plusYears(1).toString();
            chunks.add(new TransferChunk(bId, remainingToDeduct, mfg, exp));
        }

        adminMed.setStock(currentTotal - transferQty);
        adminMedRepository.save(adminMed);

        // 2. Sync with Pharmacy Medicine table (check by SKU or Name regardless of soft-delete status to avoid unique constraint violations)
        Optional<Medicine> pharmacyMedOpt = (adminMed.getSku() != null && !adminMed.getSku().isBlank())
                ? pharmacyMedicineRepository.findBySku(adminMed.getSku().trim())
                : Optional.empty();

        if (pharmacyMedOpt.isEmpty() && adminMed.getName() != null) {
            pharmacyMedOpt = pharmacyMedicineRepository.findAll().stream()
                    .filter(m -> m.getName() != null && m.getName().equalsIgnoreCase(adminMed.getName()))
                    .findFirst();
        }

        Medicine pharmacyMed;
        if (pharmacyMedOpt.isPresent()) {
            pharmacyMed = pharmacyMedOpt.get();
            pharmacyMed.setSku(adminMed.getSku());
            pharmacyMed.setName(adminMed.getName());
            pharmacyMed.setDeleted(false);
        } else {
            pharmacyMed = new Medicine();
            pharmacyMed.setSku(adminMed.getSku());
            pharmacyMed.setName(adminMed.getName());
            pharmacyMed.setDeleted(false);
        }

        pharmacyMed.setGroup(adminMed.getGroup());
        pharmacyMed.setManufacturer(adminMed.getManufacturer());
        pharmacyMed.setDosageForm(adminMed.getDosageForm());
        pharmacyMed.setStrength(adminMed.getStrength());
        pharmacyMed.setPrice(adminMed.getPrice());
        pharmacyMed.setContractPrice(adminMed.getContractPrice());
        pharmacyMed.setRefrigerated(adminMed.getRefrigerated());
        pharmacyMed.setControlled(adminMed.getControlled());
        pharmacyMed.setFlammable(adminMed.getFlammable());
        pharmacyMed.setHowToUse(adminMed.getHowToUse());
        pharmacyMed.setSideEffects(adminMed.getSideEffects());
        pharmacyMed.setLastUpdated(LocalDateTime.now());

        pharmacyMed = pharmacyMedicineRepository.save(pharmacyMed);

        // 3. Create or update batch stock entries in Pharmacy MedicineStock table for each batch chunk
        if (pharmacyMed.getStockBatches() == null) {
            pharmacyMed.setStockBatches(new ArrayList<>());
        }

        for (TransferChunk chunk : chunks) {
            final String targetBatchId = chunk.batchId;
            Optional<MedicineStock> existingPharmacyBatch = pharmacyMed.getStockBatches().stream()
                    .filter(b -> b.getVendorBatchId() != null &&
                                 b.getVendorBatchId().equalsIgnoreCase(targetBatchId))
                    .findFirst();

            if (existingPharmacyBatch.isPresent()) {
                MedicineStock pBatch = existingPharmacyBatch.get();
                pBatch.setDeleted(false);
                pBatch.setQuantity((pBatch.getQuantity() != null ? pBatch.getQuantity() : 0) + chunk.qty);
                pharmacyStockRepository.save(pBatch);
            } else {
                MedicineStock newStockBatch = new MedicineStock();
                newStockBatch.setMedicine(pharmacyMed);
                newStockBatch.setVendorBatchId(chunk.batchId);
                newStockBatch.setQuantity(chunk.qty);
                newStockBatch.setManufacturingDate(chunk.mfgDate);
                newStockBatch.setExpiryDate(chunk.expDate);
                newStockBatch.setDeleted(false);
                pharmacyStockRepository.save(newStockBatch);
                pharmacyMed.getStockBatches().add(newStockBatch);
            }
        }

        // 4. Record exactly ONE consolidated stock movement record in the ledger
        String recordedBatch = chunks.isEmpty()
                ? (adminMed.getSku() != null ? adminMed.getSku() : "N/A")
                : chunks.get(0).batchId;
        String recordedUser = (user != null && !user.trim().isEmpty()) ? user : "Admin (Stock Transfer)";

        recordMedicineStockMovement(
                adminMed,
                recordedBatch,
                transferQty,
                "OUT",
                "Pharmacy",
                recordedUser
        );

        return adminMed;
    }
}
