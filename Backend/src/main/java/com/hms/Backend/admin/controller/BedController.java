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
    private final com.hms.Backend.admin.service.BedAssignmentService bedAssignmentService;

    public BedController(BedRepository bedRepository, com.hms.Backend.admin.service.BedAssignmentService bedAssignmentService) {
        this.bedRepository = bedRepository;
        this.bedAssignmentService = bedAssignmentService;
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

    // POST - Assign patient and doctor to bed
    @PostMapping("/{id}/assign")
    public ResponseEntity<Bed> assignPatientAndDoctor(@PathVariable Long id, @RequestBody java.util.Map<String, String> payload) {
        try {
            String patientName = payload.get("patientName");
            String doctorId = payload.get("doctorId");
            String doctorName = payload.get("doctorName");
            
            Bed assignedBed = bedAssignmentService.assignPatientAndDoctor(id, patientName, doctorId, doctorName);
            return ResponseEntity.ok(assignedBed);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
}

