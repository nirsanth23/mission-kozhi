package com.hms.Backend.pharmacist.controller;

import java.util.List;
import java.util.Map;

import com.hms.Backend.pharmacist.dto.MedicineDto;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.pharmacist.service.MedicineService;

@RestController
@RequestMapping("/api/medicines")
public class MedicineController {

    @Autowired
    private MedicineService medicineService;

    @GetMapping
    public List<MedicineDto> getAllMedicines() {
        return medicineService.getAllMedicines();
    }

    @GetMapping("/{id}")
    public MedicineDto getMedicine(@PathVariable Long id) {
        return medicineService.getMedicineById(id);
    }

    @PostMapping
    public MedicineDto createMedicine(@RequestBody MedicineDto payload) {
        return medicineService.createMedicine(payload);
    }

    @PostMapping("/{id}/stock")
    public MedicineDto addStock(@PathVariable Long id,
    @RequestBody Map<String, Object> payload) {
        return medicineService.addStock(id, payload);
    }

    @PutMapping("/{id}/stock/{stockId}")
    public MedicineDto updateStock(@PathVariable Long id,
    @PathVariable Long stockId,
    @RequestBody Map<String, Object> payload) {
        return medicineService.updateStock(id, stockId, payload);
    }

    @DeleteMapping("/{id}/stock/{stockId}")
    public MedicineDto deleteStock(@PathVariable Long id,
    @PathVariable Long stockId,
    @RequestParam(value = "reason", required = false) String reason) {
        return medicineService.deleteStock(id, stockId, reason);
    }

    @PutMapping("/{id}")
    public MedicineDto updateMedicine(@PathVariable Long id,
    @RequestBody MedicineDto payload) {
        return medicineService.updateMedicine(id, payload);
    }

    @DeleteMapping("/{id}")
    public void deleteMedicine(@PathVariable Long id,
    @RequestParam(value = "reason", required = false) String reason) {
        medicineService.deleteMedicine(id, reason);
    }

    @GetMapping("/{id}/usage")
    public List<Map<String, Object>> getUsage(
            @PathVariable Long id,
            @RequestParam(value = "timeframe", defaultValue = "DAILY") String timeframe) {
        return medicineService.getMedicineUsage(id, timeframe);
    }
}
