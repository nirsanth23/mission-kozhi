package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.repository.WardRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/wards")
public class WardController {

    private final WardRepository wardRepository;
    private final com.hms.Backend.admin.service.WardService wardService;

    public WardController(WardRepository wardRepository, com.hms.Backend.admin.service.WardService wardService) {
        this.wardRepository = wardRepository;
        this.wardService = wardService;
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
        // The 'capacity' field in the request will represent the number of rooms to create
        return wardService.createWardWithRooms(ward, ward.getCapacity());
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

    @Autowired
    private com.hms.Backend.admin.repository.BedRepository bedRepository;

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteWard(@PathVariable Long id) {
        return wardRepository.findById(id)
                .map(ward -> {
                    // Delete all beds associated with this ward name
                    List<com.hms.Backend.admin.model.Bed> beds = bedRepository.findByWardUnit(ward.getName());
                    bedRepository.deleteAll(beds);
                    
                    // Delete the ward
                    wardRepository.delete(ward);
                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
