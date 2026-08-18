package com.hms.Backend.admin.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.AdminInventoryMedicine;
import com.hms.Backend.admin.model.AdminInventoryMedicineStock;
import com.hms.Backend.admin.service.AdminInventoryMedicineService;

@RestController
@RequestMapping("/api/admin/inventory-medicines")
public class AdminInventoryMedicineController {

    private final AdminInventoryMedicineService adminMedicineService;

    public AdminInventoryMedicineController(AdminInventoryMedicineService adminMedicineService) {
        this.adminMedicineService = adminMedicineService;
    }

    @GetMapping
    public List<AdminInventoryMedicine> getAllMedicines() {
        return adminMedicineService.getAllMedicines();
    }

    @PostMapping
    public AdminInventoryMedicine createMedicine(@RequestBody AdminInventoryMedicine med) {
        return adminMedicineService.createMedicine(med);
    }

    @PostMapping("/{id}/batches")
    public AdminInventoryMedicine addStockBatch(@PathVariable Long id, @RequestBody AdminInventoryMedicineStock batch) {
        return adminMedicineService.addStockBatch(id, batch);
    }

    @PutMapping("/{id}")
    public AdminInventoryMedicine updateMedicine(@PathVariable Long id, @RequestBody AdminInventoryMedicine med) {
        return adminMedicineService.updateMedicine(id, med);
    }

    @DeleteMapping("/{id}")
    public void deleteMedicine(
            @PathVariable Long id, 
            @org.springframework.web.bind.annotation.RequestParam(value = "reason", required = false) String reason
    ) {
        adminMedicineService.deleteMedicine(id, reason);
    }

    @DeleteMapping("/{medId}/batches/{batchId}")
    public AdminInventoryMedicine deleteStockBatch(
            @PathVariable Long medId, 
            @PathVariable Long batchId,
            @org.springframework.web.bind.annotation.RequestParam(value = "reason", required = false) String reason
    ) {
        return adminMedicineService.deleteStockBatch(medId, batchId, reason);
    }

    @PostMapping("/{id}/transfer")
    public AdminInventoryMedicine transferToPharmacy(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        Integer quantity = payload.get("quantity") != null ? Integer.parseInt(payload.get("quantity").toString()) : 0;
        String user = payload.get("user") != null ? payload.get("user").toString() : "Admin (Stock Transfer)";
        return adminMedicineService.transferStockToPharmacy(id, quantity, user);
    }
}
