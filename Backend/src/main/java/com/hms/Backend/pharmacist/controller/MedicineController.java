package com.hms.Backend.pharmacist.controller;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;

@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174"})
@RestController
@RequestMapping("/medicines")
public class MedicineController {

    @Autowired
    private MedicineRepository repository;

    @Autowired
    private MedicineStockRepository stockRepository;

    // Build response DTO with computed stock totals
    private Map<String, Object> toResponse(Medicine m) {
        LocalDate today = LocalDate.now();
        int totalStock = 0;
        int expiredStock = 0;

        List<Map<String, Object>> batches = new ArrayList<>();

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

                Map<String, Object> batchMap = new LinkedHashMap<>();
                batchMap.put("id", batch.getId());
                batchMap.put("quantity", qty);
                batchMap.put("manufacturingDate", batch.getManufacturingDate());
                batchMap.put("expiryDate", batch.getExpiryDate());
                batchMap.put("expired", expired);
                batches.add(batchMap);
            }
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("id", m.getId());
        res.put("name", m.getName());
        res.put("group", m.getGroup());
        res.put("manufacturer", m.getManufacturer());
        res.put("dosageForm", m.getDosageForm());
        res.put("strength", m.getStrength());
        res.put("price", m.getPrice());
        res.put("lastUpdated", m.getLastUpdated());
        res.put("howToUse", m.getHowToUse());
        res.put("sideEffects", m.getSideEffects());
        res.put("stock", totalStock);
        res.put("expiredStock", expiredStock);
        res.put("activeStock", totalStock - expiredStock);
        res.put("stockBatches", batches);
        return res;
    }

    @GetMapping
    public List<Map<String, Object>> getAllMedicines() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Medicine m : repository.findAll()) result.add(toResponse(m));
        return result;
    }

    @GetMapping("/{id}")
    public Map<String, Object> getMedicine(@PathVariable Long id) {
        Medicine m = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));
        return toResponse(m);
    }

    // POST /medicines — create a NEW medicine (block if name already exists)
    @PostMapping
    public Map<String, Object> createMedicine(@RequestBody Map<String, Object> payload) {
        String name = (String) payload.get("name");

        if (repository.findByNameIgnoreCase(name).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Medicine with this name already exists. Please add a new stock batch instead."
            );
        }

        Medicine medicine = new Medicine();
        medicine.setName(name);
        medicine.setGroup((String) payload.get("group"));
        medicine.setManufacturer((String) payload.get("manufacturer"));
        medicine.setDosageForm((String) payload.get("dosageForm"));
        medicine.setStrength((String) payload.get("strength"));
        medicine.setPrice((String) payload.get("price"));
        medicine.setHowToUse((String) payload.get("howToUse"));
        medicine.setSideEffects((String) payload.get("sideEffects"));
        medicine.setLastUpdated((String) payload.get("lastUpdated"));
        Medicine saved = repository.save(medicine);

        MedicineStock batch = new MedicineStock();
        batch.setQuantity(payload.get("stock") != null ? ((Number) payload.get("stock")).intValue() : 0);
        batch.setManufacturingDate((String) payload.get("manufacturingDate"));
        batch.setExpiryDate((String) payload.get("expiryDate"));
        batch.setMedicine(saved);
        stockRepository.save(batch);

        return toResponse(repository.findById(saved.getId()).get());
    }

    // POST /medicines/{id}/stock — add a new batch to existing medicine
    @PostMapping("/{id}/stock")
    public Map<String, Object> addStock(@PathVariable Long id,
                                        @RequestBody Map<String, Object> payload) {
        Medicine medicine = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));

        MedicineStock batch = new MedicineStock();
        batch.setQuantity(payload.get("quantity") != null ? ((Number) payload.get("quantity")).intValue() : 0);
        batch.setManufacturingDate((String) payload.get("manufacturingDate"));
        batch.setExpiryDate((String) payload.get("expiryDate"));
        batch.setMedicine(medicine);
        stockRepository.save(batch);

        medicine.setLastUpdated((String) payload.get("lastUpdated"));
        repository.save(medicine);

        return toResponse(repository.findById(id).get());
    }

    // DELETE /medicines/{id}/stock/{stockId} — delete a single stock batch
    @DeleteMapping("/{id}/stock/{stockId}")
    public Map<String, Object> deleteStock(@PathVariable Long id,
                                           @PathVariable Long stockId) {
        // Verify medicine exists
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found");
        }

        // Verify batch belongs to this medicine
        MedicineStock batch = stockRepository.findById(stockId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock batch not found"));

        if (!batch.getMedicine().getId().equals(id)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stock batch does not belong to this medicine");
        }

        stockRepository.deleteById(stockId);

        // Return updated medicine with recalculated totals
        return toResponse(repository.findById(id).get());
    }

    @PutMapping("/{id}")
    public Map<String, Object> updateMedicine(@PathVariable Long id,
                                              @RequestBody Map<String, Object> payload) {
        Medicine existing = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));

        existing.setName((String) payload.get("name"));
        existing.setGroup((String) payload.get("group"));
        existing.setManufacturer((String) payload.get("manufacturer"));
        existing.setDosageForm((String) payload.get("dosageForm"));
        existing.setStrength((String) payload.get("strength"));
        existing.setPrice((String) payload.get("price"));
        existing.setHowToUse((String) payload.get("howToUse"));
        existing.setSideEffects((String) payload.get("sideEffects"));
        existing.setLastUpdated((String) payload.get("lastUpdated"));

        return toResponse(repository.save(existing));
    }

    @DeleteMapping("/{id}")
    public void deleteMedicine(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found");
        }
        repository.deleteById(id);
    }
}