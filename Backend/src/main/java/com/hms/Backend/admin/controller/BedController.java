package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.repository.WardRepository;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin/beds")
public class BedController {

    private final BedRepository bedRepository;
    private final com.hms.Backend.admin.service.WardService wardService;
    private final DepartmentRepository departmentRepository;
    private final WardRepository wardRepository;

    public BedController(BedRepository bedRepository, com.hms.Backend.admin.service.WardService wardService, DepartmentRepository departmentRepository, WardRepository wardRepository) {
        this.bedRepository = bedRepository;
        this.wardService = wardService;
        this.departmentRepository = departmentRepository;
        this.wardRepository = wardRepository;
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
        autoPopulateDepartment(bed);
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
                    bed.setRoomCategory(bedDetails.getRoomCategory());
                    bed.setDepartmentId(bedDetails.getDepartmentId());
                    bed.setDepartment(bedDetails.getDepartment());
                    bed.setDepartmentCategory(bedDetails.getDepartmentCategory());
                    autoPopulateDepartment(bed);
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

    private void autoPopulateDepartment(Bed bed) {

            String assignedDept = "Unassigned";
            String assignedCategory = "Unassigned";
            Department matchedDepartment = null;

            // 1. Try to fetch strictly by bed's departmentId
            if (bed.getDepartmentId() != null) {
                Optional<Department> deptOpt = departmentRepository.findById(bed.getDepartmentId());
                if (deptOpt.isPresent()) {
                    matchedDepartment = deptOpt.get();
                }
            }

            // 2. Try to fetch by bed's wardId/wardUnit if departmentId didn't work
            if (matchedDepartment == null) {
                Ward matchedWard = null;
                if (bed.getWardId() != null) {
                    Optional<Ward> wardOpt = wardRepository.findById(bed.getWardId());
                    if (wardOpt.isPresent()) {
                        matchedWard = wardOpt.get();
                    }
                }
                if (matchedWard == null && bed.getWardUnit() != null && !bed.getWardUnit().trim().isEmpty()) {
                    Optional<Ward> wardOpt = wardRepository.findByNameIgnoreCase(bed.getWardUnit().trim());
                    if (wardOpt.isPresent()) {
                        matchedWard = wardOpt.get();
                    }
                }
                
                if (matchedWard != null && matchedWard.getDepartmentId() != null) {
                    Optional<Department> dOpt = departmentRepository.findById(matchedWard.getDepartmentId());
                    if (dOpt.isPresent()) {
                        matchedDepartment = dOpt.get();
                    }
                }
            }

            // Extract name and type from matched Department
            if (matchedDepartment != null) {
                assignedDept = matchedDepartment.getName();
                assignedCategory = matchedDepartment.getType();
            }

        bed.setDepartment(assignedDept);
        bed.setDepartmentCategory(assignedCategory);
    }

}