package com.hms.Backend.admin.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.BloodUnit;
import com.hms.Backend.admin.service.BloodUnitService;
import org.springframework.web.bind.annotation.RequestParam;

@RestController
@RequestMapping("/api/admin/blood-units")
public class BloodUnitController {

    private final BloodUnitService bloodUnitService;

    public BloodUnitController(BloodUnitService bloodUnitService) {
        this.bloodUnitService = bloodUnitService;
    }

    @GetMapping
    public List<BloodUnit> getAllBloodUnits() {
        return bloodUnitService.getAllBloodUnits();
    }

    @GetMapping("/{id}")
    public BloodUnit getBloodUnitById(@PathVariable Long id) {
        return bloodUnitService.getBloodUnitById(id);
    }

    @PostMapping
    public BloodUnit createBloodUnit(@RequestBody BloodUnit unit) {
        return bloodUnitService.createBloodUnit(unit);
    }

    @PutMapping("/{id}")
    public BloodUnit updateBloodUnit(@PathVariable Long id, @RequestBody BloodUnit unit) {
        return bloodUnitService.updateBloodUnit(id, unit);
    }

    @DeleteMapping("/{id}")
    public void deleteBloodUnit(@PathVariable Long id, @RequestParam(required = false) String reason) {
        bloodUnitService.deleteBloodUnit(id, reason);
    }
}
