package com.hms.Backend.admin.service;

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
import com.hms.Backend.admin.repository.AdminInventoryMedicineRepository;
import com.hms.Backend.admin.repository.AdminInventoryMedicineStockRepository;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;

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
        med.setId(null); // Force creation of a brand new database record with unique auto-generated ID
        if (med.getSku() == null || med.getSku().trim().isEmpty() || adminMedRepository.findBySku(med.getSku().trim()).isPresent()) {
            List<AdminInventoryMedicine> all = adminMedRepository.findAll();
            long maxNum = 0;
            for (AdminInventoryMedicine m : all) {
                if (m.getSku() != null) {
                    String s = m.getSku();
                    int idx = s.lastIndexOf('-');
                    if (idx != -1) {
                        try {
                            long n = Long.parseLong(s.substring(idx + 1));
                            if (n > maxNum) maxNum = n;
                        } catch (Exception ignored) {}
                    }
                }
            }
            long nextNum = maxNum + 1;
            String generatedSku = "SKU-MED-" + nextNum;
            while (adminMedRepository.findBySku(generatedSku).isPresent()) {
                nextNum++;
                generatedSku = "SKU-MED-" + nextNum;
            }
            med.setSku(generatedSku);
        } else {
            med.setSku(med.getSku().trim());
        }
        med.setDeleted(false);
        AdminInventoryMedicine saved = adminMedRepository.save(med);

        // Create initial stock batch entry in admin_inventory_medicine_stock table
        AdminInventoryMedicineStock batch = new AdminInventoryMedicineStock();
        batch.setAdminMedicine(saved);
        batch.setBatchId(saved.getBatchId() != null ? saved.getBatchId() : "BAT-" + System.currentTimeMillis());
        batch.setQuantity(saved.getStock() != null ? saved.getStock() : 0);
        batch.setManufacturingDate(LocalDate.now().toString());
        batch.setExpiryDate(saved.getExpirationDate() != null ? saved.getExpirationDate().toString() : LocalDate.now().plusYears(1).toString());
        batch.setDeleted(false);
        adminStockRepository.save(batch);

        return saved;
    }

    public AdminInventoryMedicine addStockBatch(Long medId, AdminInventoryMedicineStock batchInput) {
        AdminInventoryMedicine med = adminMedRepository.findById(medId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin Medicine not found"));

        AdminInventoryMedicineStock batch = new AdminInventoryMedicineStock();
        batch.setAdminMedicine(med);
        batch.setBatchId(batchInput.getBatchId() != null ? batchInput.getBatchId() : "BAT-" + System.currentTimeMillis());
        batch.setQuantity(batchInput.getQuantity() != null ? batchInput.getQuantity() : 0);
        batch.setManufacturingDate(batchInput.getManufacturingDate() != null ? batchInput.getManufacturingDate() : LocalDate.now().toString());
        batch.setExpiryDate(batchInput.getExpiryDate() != null ? batchInput.getExpiryDate() : LocalDate.now().plusYears(1).toString());
        batch.setDeleted(false);
        adminStockRepository.save(batch);

        int newTotal = (med.getStock() != null ? med.getStock() : 0) + batch.getQuantity();
        med.setStock(newTotal);
        adminMedRepository.save(med);

        return getMedicineById(medId).orElse(med);
    }

    public AdminInventoryMedicine updateMedicine(Long id, AdminInventoryMedicine details) {
        AdminInventoryMedicine existing = adminMedRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin Medicine not found"));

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

    public void deleteMedicine(Long id) {
        AdminInventoryMedicine existing = adminMedRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin Medicine not found"));
        existing.setDeleted(true);
        adminMedRepository.save(existing);
    }

    public AdminInventoryMedicine transferStockToPharmacy(Long adminMedId, Integer transferQty) {
        AdminInventoryMedicine adminMed = adminMedRepository.findById(adminMedId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin Medicine not found"));

        if (transferQty == null || transferQty <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid transfer quantity");
        }

        int currentTotal = adminMed.getStock() != null ? adminMed.getStock() : 0;
        if (currentTotal < transferQty) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient admin stock");
        }

        // 1. Deduct from Admin Medicine Stock Batches
        int remainingToDeduct = transferQty;
        String transferredBatchId = adminMed.getBatchId();
        if (adminMed.getStockBatches() != null) {
            for (AdminInventoryMedicineStock batch : adminMed.getStockBatches()) {
                if (batch.getDeleted() != null && batch.getDeleted()) continue;
                int bQty = batch.getQuantity() != null ? batch.getQuantity() : 0;
                if (bQty <= 0) continue;

                transferredBatchId = batch.getBatchId();
                if (bQty >= remainingToDeduct) {
                    batch.setQuantity(bQty - remainingToDeduct);
                    adminStockRepository.save(batch);
                    remainingToDeduct = 0;
                    break;
                } else {
                    remainingToDeduct -= bQty;
                    batch.setQuantity(0);
                    adminStockRepository.save(batch);
                }
            }
        }

        adminMed.setStock(currentTotal - transferQty);
        adminMedRepository.save(adminMed);

        // 2. Sync with Pharmacy Medicine table
        Optional<Medicine> pharmacyMedOpt = pharmacyMedicineRepository.findAll().stream()
                .filter(m -> (m.getDeleted() == null || !m.getDeleted()) &&
                             ((m.getSku() != null && m.getSku().equalsIgnoreCase(adminMed.getSku())) ||
                              (m.getName() != null && m.getName().equalsIgnoreCase(adminMed.getName()))))
                .findFirst();

        Medicine pharmacyMed;
        if (pharmacyMedOpt.isPresent()) {
            pharmacyMed = pharmacyMedOpt.get();
            pharmacyMed.setSku(adminMed.getSku());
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

        // 3. Create batch stock entry in Pharmacy MedicineStock table
        MedicineStock stockBatch = new MedicineStock();
        stockBatch.setMedicine(pharmacyMed);
        stockBatch.setVendorBatchId(transferredBatchId != null ? transferredBatchId : "BAT-" + System.currentTimeMillis());
        stockBatch.setQuantity(transferQty);
        stockBatch.setManufacturingDate(LocalDate.now().toString());
        stockBatch.setExpiryDate(adminMed.getExpirationDate() != null ? adminMed.getExpirationDate().toString() : LocalDate.now().plusYears(1).toString());
        stockBatch.setDeleted(false);

        pharmacyStockRepository.save(stockBatch);

        return adminMed;
    }
}
