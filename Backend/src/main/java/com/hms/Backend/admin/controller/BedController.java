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
    public List<Bed> getAllBeds(@RequestParam(required = false) String status) {
        if (status != null && !status.isEmpty()) {
            // For operational queries (e.g. status=Available), additionally exclude beds
            // whose parent Ward is Inactive — an Available bed in an Inactive Ward is
            // not operationally available even though its own status field is Available.
            boolean isOperationalQuery = "Available".equalsIgnoreCase(status);
            return bedRepository.findAll().stream()
                    .filter(b -> status.equalsIgnoreCase(b.getStatus()))
                    .filter(b -> {
                        if (!isOperationalQuery) return true; // historical queries pass through
                        // 1. Check parent ward status (for inpatient beds)
                        Ward parentWard = null;
                        if (b.getWardId() != null) {
                            parentWard = wardRepository.findById(b.getWardId()).orElse(null);
                        }
                        if (parentWard == null && b.getWardUnit() != null && !b.getWardUnit().trim().isEmpty()) {
                            parentWard = wardRepository.findByNameIgnoreCase(b.getWardUnit().trim()).orElse(null);
                        }
                        if (parentWard != null && "Inactive".equalsIgnoreCase(parentWard.getStatus())) {
                            return false;
                        }

                        // 2. Check parent department status (for service rooms)
                        Department parentDept = null;
                        if (b.getDepartmentId() != null) {
                            parentDept = departmentRepository.findById(b.getDepartmentId()).orElse(null);
                        }
                        if (parentDept != null && "Inactive".equalsIgnoreCase(parentDept.getStatus())) {
                            return false;
                        }

                        return true;
                    })
                    .collect(java.util.stream.Collectors.toList());
        }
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
    public ResponseEntity<?> createBed(@RequestBody Bed bed) {
        if (bed.getWardId() != null) {
            java.util.Optional<Bed> existing = bedRepository.findByWardIdAndBedNumber(bed.getWardId(), bed.getBedNumber());
            if (existing.isPresent()) {
                return ResponseEntity.badRequest().body(java.util.Map.of("message", "Room number already exists in this ward."));
            }
        } else if (bed.getDepartmentId() != null) {
            java.util.Optional<Bed> existing = bedRepository.findByDepartmentIdAndBedNumber(bed.getDepartmentId(), bed.getBedNumber());
            if (existing.isPresent()) {
                return ResponseEntity.badRequest().body(java.util.Map.of("message", "Room number already exists in this department."));
            }
        }
        autoPopulateDepartment(bed);
        return ResponseEntity.ok(bedRepository.save(bed));
    }

    // PUT - update a bed
    @PutMapping("/{id}")
    public ResponseEntity<?> updateBed(@PathVariable Long id, @RequestBody Bed bedDetails) {
        return bedRepository.findById(id)
                .map(bed -> {
                    boolean checkDuplicate = false;
                    if (bed.getBedNumber() != bedDetails.getBedNumber()) checkDuplicate = true;
                    if (bedDetails.getWardId() != null && !bedDetails.getWardId().equals(bed.getWardId())) checkDuplicate = true;
                    if (bedDetails.getDepartmentId() != null && !bedDetails.getDepartmentId().equals(bed.getDepartmentId())) checkDuplicate = true;
                    
                    if (checkDuplicate) {
                        if (bedDetails.getWardId() != null) {
                            java.util.Optional<Bed> existing = bedRepository.findByWardIdAndBedNumber(bedDetails.getWardId(), bedDetails.getBedNumber());
                            if (existing.isPresent() && !existing.get().getId().equals(id)) {
                                return ResponseEntity.badRequest().body(java.util.Map.of("message", "Room number already exists in this ward."));
                            }
                        } else if (bedDetails.getDepartmentId() != null) {
                            java.util.Optional<Bed> existing = bedRepository.findByDepartmentIdAndBedNumber(bedDetails.getDepartmentId(), bedDetails.getBedNumber());
                            if (existing.isPresent() && !existing.get().getId().equals(id)) {
                                return ResponseEntity.badRequest().body(java.util.Map.of("message", "Room number already exists in this department."));
                            }
                        }
                    }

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

    // DELETE - deactivate a bed
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteBed(@PathVariable Long id) {
        return bedRepository.findById(id)
                .map(bed -> {
                    if ("Occupied".equalsIgnoreCase(bed.getStatus())) {
                        return ResponseEntity.badRequest().body(java.util.Map.of("message", "This room is currently in use and cannot be deactivated."));
                    }
                    bed.setStatus("Inactive");
                    bedRepository.save(bed);
                    return ResponseEntity.ok().body(java.util.Map.of("message", "Room deactivated successfully"));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // PUT - reactivate a bed
    @PutMapping("/{id}/reactivate")
    public ResponseEntity<?> reactivateBed(@PathVariable Long id) {
        return bedRepository.findById(id)
                .map(bed -> {
                    bed.setStatus("Available");
                    bedRepository.save(bed);
                    return ResponseEntity.ok().body(java.util.Map.of("message", "Room reactivated successfully"));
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

