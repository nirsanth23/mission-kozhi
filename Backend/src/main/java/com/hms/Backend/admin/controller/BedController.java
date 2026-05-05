package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/beds")
public class BedController {

    private final BedRepository bedRepository;
    private final com.hms.Backend.admin.service.WardService wardService;

    public BedController(BedRepository bedRepository, com.hms.Backend.admin.service.WardService wardService) {
        this.bedRepository = bedRepository;
        this.wardService = wardService;
    }

    @GetMapping("/next-number/{wardName}")
    public ResponseEntity<Integer> getNextRoomNumber(@PathVariable String wardName) {
        return ResponseEntity.ok(wardService.getNextRoomNumberForWard(wardName));
    }

    // GET all beds
    @GetMapping
    public List<Bed> getAllBeds() {
        return bedRepository.findAll();
    }

    // GET beds by ward unit
    @GetMapping("/unit/{wardUnit}")
    public List<Bed> getBedsByUnit(@PathVariable String wardUnit) {
        return bedRepository.findByWardUnit(wardUnit);
    }

    // GET bed by ID
    @GetMapping("/{id}")
    public ResponseEntity<Bed> getBedById(@PathVariable Long id) {
        return bedRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // POST - create a new bed
    @PostMapping
    public Bed createBed(@RequestBody Bed bed) {
        return bedRepository.save(bed);
    }

    // PUT - update a bed
    @PutMapping("/{id}")
    public ResponseEntity<Bed> updateBed(@PathVariable Long id, @RequestBody Bed bedDetails) {
        return bedRepository.findById(id)
                .map(bed -> {
                    bed.setBedNumber(bedDetails.getBedNumber());
                    bed.setPatientName(bedDetails.getPatientName());
                    bed.setStatus(bedDetails.getStatus());
                    bed.setWardUnit(bedDetails.getWardUnit());
                    return ResponseEntity.ok(bedRepository.save(bed));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // DELETE - delete a bed
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBed(@PathVariable Long id) {
        return bedRepository.findById(id)
                .map(bed -> {
                    bedRepository.delete(bed);
                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}

