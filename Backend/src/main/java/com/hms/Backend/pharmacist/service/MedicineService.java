package com.hms.Backend.pharmacist.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.hms.Backend.pharmacist.dto.MedicineDto;
import com.hms.Backend.pharmacist.dto.MedicineStockDto;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;

@Service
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
                batchDto.setQuantity(qty);
                batchDto.setManufacturingDate(batch.getManufacturingDate());
                batchDto.setExpiryDate(batch.getExpiryDate());
                batchDto.setExpired(expired);
                batches.add(batchDto);
            }
        }
        MedicineDto res = new MedicineDto();
        res.setId(m.getId());
        res.setName(m.getName());
        res.setGroup(m.getGroup());
        res.setManufacturer(m.getManufacturer());
        res.setDosageForm(m.getDosageForm());
        res.setStrength(m.getStrength());
        res.setPrice(m.getPrice());
        res.setLastUpdated(m.getLastUpdated());
        res.setHowToUse(m.getHowToUse());
        res.setSideEffects(m.getSideEffects());
        res.setStock(totalStock);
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
        medicine.setName(name);
        medicine.setGroup(payload.getGroup());
        medicine.setManufacturer(payload.getManufacturer());
        medicine.setDosageForm(payload.getDosageForm());
        medicine.setStrength(payload.getStrength());
        medicine.setPrice(payload.getPrice());
        medicine.setHowToUse(payload.getHowToUse());
        medicine.setSideEffects(payload.getSideEffects());
        medicine.setLastUpdated(payload.getLastUpdated());
        Medicine saved = medicineRepository.save(medicine);

        MedicineStock batch = new MedicineStock();
        batch.setQuantity(payload.getStock() != null ? payload.getStock() : 0);
        // No manufacturing/expiry on DTO top-level; ignore if not provided via stockBatches
        batch.setManufacturingDate(null);
        batch.setExpiryDate(null);
        batch.setMedicine(saved);
        medicineStockRepository.save(batch);
        medicineStockRepository.flush();

        if (saved.getStockBatches() == null) {
            saved.setStockBatches(new ArrayList<>());
        }
        saved.getStockBatches().add(batch);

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
        medicineStockRepository.save(batch);

        medicine.setLastUpdated((String) payload.get("lastUpdated"));
        medicineRepository.save(medicine);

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
        existing.setName(payload.getName());
        existing.setGroup(payload.getGroup());
        existing.setManufacturer(payload.getManufacturer());
        existing.setDosageForm(payload.getDosageForm());
        existing.setStrength(payload.getStrength());
        existing.setPrice(payload.getPrice());
        existing.setHowToUse(payload.getHowToUse());
        existing.setSideEffects(payload.getSideEffects());
        existing.setLastUpdated(payload.getLastUpdated());

        return toDto(medicineRepository.save(existing));
    }

    public void deleteMedicine(Long id) {
        if (!medicineRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found");
        }
        medicineRepository.deleteById(id);
    }
}
