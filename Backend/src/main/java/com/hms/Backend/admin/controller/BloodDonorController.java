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

import com.hms.Backend.admin.annotation.Auditable;
import com.hms.Backend.admin.model.BloodDonor;
import com.hms.Backend.admin.service.BloodDonorService;

@RestController
@RequestMapping("/api/admin/donors")
public class BloodDonorController {

    private final BloodDonorService bloodDonorService;

    public BloodDonorController(BloodDonorService bloodDonorService) {
        this.bloodDonorService = bloodDonorService;
    }

    @GetMapping
    public List<BloodDonor> getAllDonors() {
        return bloodDonorService.getAllDonors();
    }

    @PostMapping
    @Auditable(action = "CREATE", module = "Blood Bank")
    public BloodDonor createDonor(@RequestBody BloodDonor donor) {
        return bloodDonorService.createDonor(donor);
    }

    @PutMapping("/{id}")
    @Auditable(action = "UPDATE", module = "Blood Bank")
    public BloodDonor updateDonor(@PathVariable Long id, @RequestBody BloodDonor donor) {
        return bloodDonorService.updateDonor(id, donor);
    }

    @DeleteMapping("/{id}")
    @Auditable(action = "DELETE", module = "Blood Bank")
    public void deleteDonor(@PathVariable Long id) {
        bloodDonorService.deleteDonor(id);
    }
}
