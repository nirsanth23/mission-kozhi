package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.repository.WardRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/wards")
public class WardController {

    private final WardRepository wardRepository;

    public WardController(WardRepository wardRepository) {
        this.wardRepository = wardRepository;
    }

    @GetMapping
    public List<Ward> getAllWards() {
        return wardRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Ward> getWardById(@PathVariable Long id) {
        return wardRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Ward createWard(@RequestBody Ward ward) {
        return wardRepository.save(ward);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Ward> updateWard(@PathVariable Long id, @RequestBody Ward wardDetails) {
        return wardRepository.findById(id)
                .map(ward -> {
                    ward.setName(wardDetails.getName());
                    ward.setCategory(wardDetails.getCategory());
                    ward.setFloor(wardDetails.getFloor());
                    ward.setCapacity(wardDetails.getCapacity());
                    ward.setDescription(wardDetails.getDescription());
                    return ResponseEntity.ok(wardRepository.save(ward));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteWard(@PathVariable Long id) {
        return wardRepository.findById(id)
                .map(ward -> {
                    wardRepository.delete(ward);
                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
