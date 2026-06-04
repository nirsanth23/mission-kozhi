package com.hms.Backend.pharmacist.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.pharmacist.dto.MedicineDto;
import com.hms.Backend.pharmacist.dto.MedicineStockDto;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;

@Service
@Transactional
public class MedicineService {

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private MedicineStockRepository medicineStockRepository;

    // Compute inventory totals server-side so every client sees identical stock and expiry calculations.
    public MedicineDto toDto(Medicine m) {
        LocalDate today = LocalDate.now();
        int totalStock = 0;
        int expiredStock = 0;

        List<MedicineStockDto> batches = new ArrayList<>();

        if (m.getStockBatches() != null) {
            for (MedicineStock batch : m.getStockBatches()) {
                Integer batchQty = batch.getQuantity();
                int qty = batchQty != null ? batchQty : 0;
                totalStock += qty;

                boolean expired = false;
                if (batch.getExpiryDate() != null && !batch.getExpiryDate().isEmpty()) {
                    try {
                        LocalDate expiry = LocalDate.parse(batch.getExpiryDate());
                        if (expiry.isBefore(today)) {
                            expiredStock += qty;
                            expired = true;
                        }
                    } catch (Exception ignored) {}
                }

                MedicineStockDto batchDto = new MedicineStockDto();
                batchDto.setId(batch.getId());
                batchDto.setVendorBatchId(batch.getVendorBatchId());
                batchDto.setQuantity(qty);
                batchDto.setManufacturingDate(batch.getManufacturingDate());
                batchDto.setExpiryDate(batch.getExpiryDate());
                batchDto.setExpired(expired);
                batches.add(batchDto);
            }
        }
        MedicineDto res = new MedicineDto();
        res.setId(m.getId());
        res.setSku(m.getSku());
        res.setName(m.getName());
        res.setGroup(m.getGroup());
        res.setManufacturer(m.getManufacturer());
        res.setDosageForm(m.getDosageForm());
        res.setStrength(m.getStrength());
        res.setPrice(m.getPrice() != null ? m.getPrice().toString() : null);
        res.setContractPrice(m.getContractPrice() != null ? m.getContractPrice().toString() : null);
        res.setManufacturingDate(
            m.getStockBatches() != null && !m.getStockBatches().isEmpty()
                ? m.getStockBatches().get(0).getManufacturingDate()
                : null
        );
        res.setLastUpdated(m.getLastUpdated() != null ? m.getLastUpdated().toString() : null);
        res.setHowToUse(m.getHowToUse());
        res.setSideEffects(m.getSideEffects());
        res.setStock(totalStock);
        res.setVendorBatchId(m.getStockBatches() != null && !m.getStockBatches().isEmpty() ? m.getStockBatches().get(0).getVendorBatchId() : null);
        res.setExpiryDate(m.getStockBatches() != null && !m.getStockBatches().isEmpty() ? m.getStockBatches().get(0).getExpiryDate() : null);
        res.setExpiredStock(expiredStock);
        res.setActiveStock(totalStock - expiredStock);
        res.setStockBatches(batches);
        return res;
    }

    public List<MedicineDto> getAllMedicines() {
        List<MedicineDto> result = new ArrayList<>();
        for (Medicine m : medicineRepository.findAll()) {
            result.add(toDto(m));
        }
        return result;
    }

    public MedicineDto getMedicineById(Long id) {
        Medicine m = medicineRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));
        return toDto(m);
    }

    // Prevent duplicate medicine records so stock history stays consolidated under a single medicine.
    public MedicineDto createMedicine(MedicineDto payload) {
        String name = payload.getName();

        if (medicineRepository.findByNameIgnoreCase(name).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Medicine with this name already exists. Please add a new stock batch instead."
            );
        }

        Medicine medicine = new Medicine();
        medicine.setSku(generateNextSku());
        medicine.setName(name);
        medicine.setGroup(payload.getGroup());
        medicine.setManufacturer(payload.getManufacturer());
        medicine.setDosageForm(payload.getDosageForm());
        medicine.setStrength(payload.getStrength());
        medicine.setPrice(payload.getPrice() != null ? new java.math.BigDecimal(payload.getPrice()) : null);
        medicine.setContractPrice(payload.getContractPrice() != null ? new java.math.BigDecimal(payload.getContractPrice()) : null);
        medicine.setHowToUse(payload.getHowToUse());
        medicine.setSideEffects(payload.getSideEffects());
        medicine.setLastUpdated(payload.getLastUpdated() != null ? payload.getLastUpdated() : LocalDateTime.now());
        Medicine saved = medicineRepository.save(medicine);

        MedicineStock batch = new MedicineStock();
        batch.setQuantity(payload.getStock() != null ? payload.getStock() : 0);
        batch.setManufacturingDate((String) payload.getManufacturingDate());
        batch.setExpiryDate(payload.getExpiryDate());
        batch.setMedicine(saved);
        MedicineStock savedBatch = medicineStockRepository.save(batch);
        savedBatch.setVendorBatchId("VB-" + savedBatch.getId());
        savedBatch = medicineStockRepository.save(savedBatch);
        medicineStockRepository.flush();

        if (saved.getStockBatches() == null) {
            saved.setStockBatches(new ArrayList<>());
        }
        saved.getStockBatches().add(savedBatch);

        return toDto(saved);
    }

    // Add stock as independent batches to preserve expiry/manufacturing traceability per lot.
    public MedicineDto addStock(Long medicineId, Map<String, Object> payload) {
        Medicine medicine = medicineRepository.findById(medicineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));

        MedicineStock batch = new MedicineStock();
        batch.setQuantity(payload.get("quantity") != null ? ((Number) payload.get("quantity")).intValue() : 0);
        batch.setManufacturingDate((String) payload.get("manufacturingDate"));
        batch.setExpiryDate((String) payload.get("expiryDate"));
        batch.setMedicine(medicine);
        MedicineStock savedBatch = medicineStockRepository.save(batch);
        savedBatch.setVendorBatchId("VB-" + savedBatch.getId());
        medicineStockRepository.save(savedBatch);

        Object lastUpdatedVal = payload.get("lastUpdated");
        if (lastUpdatedVal instanceof String && !((String) lastUpdatedVal).isEmpty()) {
            try {
                medicine.setLastUpdated(LocalDateTime.parse((String) lastUpdatedVal));
            } catch (Exception e) {
                medicine.setLastUpdated(LocalDateTime.now());
            }
        } else {
            medicine.setLastUpdated(LocalDateTime.now());
        }
        medicineRepository.save(medicine);

        return toDto(medicineRepository.findById(medicineId).get());
    }

    public MedicineDto updateStock(Long medicineId, Long stockId, Map<String, Object> payload) {
        Medicine medicine = medicineRepository.findById(medicineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));

        MedicineStock batch = medicineStockRepository.findById(stockId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock batch not found"));

        if (!batch.getMedicine().getId().equals(medicineId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stock batch does not belong to this medicine");
        }

        if (payload.containsKey("quantity") && payload.get("quantity") != null) {
            batch.setQuantity(((Number) payload.get("quantity")).intValue());
        }
        if (payload.containsKey("manufacturingDate")) {
            batch.setManufacturingDate((String) payload.get("manufacturingDate"));
        }
        if (payload.containsKey("expiryDate")) {
            batch.setExpiryDate((String) payload.get("expiryDate"));
        }
        if (payload.containsKey("vendorBatchId") && payload.get("vendorBatchId") != null && !String.valueOf(payload.get("vendorBatchId")).trim().isEmpty()) {
            batch.setVendorBatchId(String.valueOf(payload.get("vendorBatchId")).trim());
        }

        medicineStockRepository.save(batch);

        if (payload.containsKey("lastUpdated") && payload.get("lastUpdated") != null) {
            String luVal = (String) payload.get("lastUpdated");
            if (!luVal.isEmpty()) {
                try {
                    medicine.setLastUpdated(LocalDateTime.parse(luVal));
                } catch (Exception e) {
                    medicine.setLastUpdated(LocalDateTime.now());
                }
            } else {
                medicine.setLastUpdated(LocalDateTime.now());
            }
            medicineRepository.save(medicine);
        }

        return toDto(medicineRepository.findById(medicineId).get());
    }

    public MedicineDto deleteStock(Long medicineId, Long stockId) {
        // Check parent first to return a clear 404 when the medicine itself was removed.
        if (!medicineRepository.existsById(medicineId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found");
        }

        // Enforce parent-child ownership to prevent deleting a batch from another medicine by id.
        MedicineStock batch = medicineStockRepository.findById(stockId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock batch not found"));

        if (!batch.getMedicine().getId().equals(medicineId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stock batch does not belong to this medicine");
        }

        medicineStockRepository.deleteById(stockId);

        return toDto(medicineRepository.findById(medicineId).get());
    }

    public MedicineDto updateMedicine(Long id, MedicineDto payload) {
        Medicine existing = medicineRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));
        existing.setSku((payload.getSku() == null || payload.getSku().trim().isEmpty()) ? existing.getSku() : payload.getSku().trim());
        existing.setName(payload.getName());
        existing.setGroup(payload.getGroup());
        existing.setManufacturer(payload.getManufacturer());
        existing.setDosageForm(payload.getDosageForm());
        existing.setStrength(payload.getStrength());
        existing.setPrice(payload.getPrice() != null ? new java.math.BigDecimal(payload.getPrice()) : null);
        existing.setContractPrice(
            payload.getContractPrice() == null
                ? existing.getContractPrice()
                : payload.getContractPrice()
        );
        existing.setHowToUse(payload.getHowToUse());
        existing.setSideEffects(payload.getSideEffects());
        existing.setLastUpdated(payload.getLastUpdated() != null ? payload.getLastUpdated() : LocalDateTime.now());

        return toDto(medicineRepository.save(existing));
    }

    public void deleteMedicine(Long id) {
        if (!medicineRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found");
        }
        medicineRepository.deleteById(id);
    }

    private String generateNextSku() {
        long nextNumber = medicineRepository.count() + 1;
        String sku = "SKU-" + nextNumber;

        while (medicineRepository.findBySku(sku).isPresent()) {
            nextNumber++;
            sku = "SKU-" + nextNumber;
        }

        return sku;
    }
}
