package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.repository.WardRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin/wards")
public class WardController {

    private final WardRepository wardRepository;
    private final com.hms.Backend.admin.service.WardService wardService;
    private final com.hms.Backend.receptionist.repository.InpatientRepository inpatientRepository;

    public WardController(WardRepository wardRepository, com.hms.Backend.admin.service.WardService wardService, com.hms.Backend.receptionist.repository.InpatientRepository inpatientRepository) {
        this.wardRepository = wardRepository;
        this.wardService = wardService;
        this.inpatientRepository = inpatientRepository;
    }

    @GetMapping
    public List<Ward> getAllWards(@RequestParam(required = false) String status) {
        if (status != null && !status.isEmpty()) {
            return wardRepository.findAll().stream()
                    .filter(w -> status.equalsIgnoreCase(w.getStatus()))
                    .collect(java.util.stream.Collectors.toList());
        }
        return wardRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Ward> getWardById(@PathVariable Long id) {
        return wardRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/department/{departmentId}")
    public ResponseEntity<List<Ward>> getWardsByDepartment(@PathVariable Long departmentId) {
        return ResponseEntity.ok(wardRepository.findByDepartmentId(departmentId));
    }

    @PostMapping
    public ResponseEntity<?> createWard(@RequestBody Ward ward) {
        try {
            // The 'capacity' field in the request will represent the number of rooms to create
            Ward createdWard = wardService.createWardWithRooms(ward, ward.getCapacity());
            return ResponseEntity.ok(createdWard);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(java.util.Map.of("message", "Failed to create Ward: " + e.getMessage()));
        }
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
                    if(wardDetails.getClinicalAreaType() != null) {
                        ward.setClinicalAreaType(wardDetails.getClinicalAreaType());
                    }
                    return ResponseEntity.ok(wardRepository.save(ward));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @Autowired
    private com.hms.Backend.admin.repository.BedRepository bedRepository;
    
    @Autowired
    private com.hms.Backend.admin.service.PhysicalRoomNumberValidator physicalRoomNumberValidator;

    @Autowired
    private com.hms.Backend.admin.repository.DepartmentRepository departmentRepository;

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteWard(@PathVariable Long id) {
        return wardRepository.findById(id)
                .map(ward -> {
                    // Check for dependencies: occupied beds
                    List<com.hms.Backend.admin.model.Bed> beds = new java.util.ArrayList<>(bedRepository.findByWardUnit(ward.getName()));
                    if (ward.getId() != null) {
                        beds.addAll(bedRepository.findByWardId(ward.getId()));
                    }
                    boolean hasOccupied = beds.stream().anyMatch(b -> "Occupied".equalsIgnoreCase(b.getStatus()));

                    // Check if any patient is admitted to this ward, even if they don't have a specific room assigned
                    List<com.hms.Backend.receptionist.model.Inpatient> admittedPatients = inpatientRepository.findByWardIgnoreCaseAndStatusIgnoreCaseOrderByCreatedAtDesc(ward.getName(), "ADMITTED");
                    
                    if (hasOccupied || !admittedPatients.isEmpty()) {
                        return ResponseEntity.badRequest().body(java.util.Map.of("message", "Ward cannot be deactivated while it has admitted patients or active bed occupancy."));
                    }

                    // Soft Deactivate Ward
                    ward.setStatus("Inactive");
                    wardRepository.save(ward);

                    return ResponseEntity.ok().body(java.util.Map.of("message", "Ward deactivated successfully"));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/reactivate")
    public ResponseEntity<?> reactivateWard(@PathVariable Long id) {
        return wardRepository.findById(id)
                .map(ward -> {
                    ward.setStatus("Active");
                    wardRepository.save(ward);
                    return ResponseEntity.ok().body(java.util.Map.of("message", "Ward reactivated successfully"));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{wardId}/rooms")
    public ResponseEntity<List<com.hms.Backend.admin.model.Bed>> getRoomsByWard(@PathVariable Long wardId) {
        Optional<Ward> wardOpt = wardRepository.findById(wardId);
        if (wardOpt.isPresent()) {
            List<com.hms.Backend.admin.model.Bed> beds = bedRepository.findByWardId(wardId);
            // Fallback for legacy
            if (beds.isEmpty()) {
                beds = bedRepository.findByWardUnit(wardOpt.get().getName());
            }
            return ResponseEntity.ok(beds);
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/{wardId}/rooms")
    public ResponseEntity<?> createRoomInWard(@PathVariable Long wardId, @RequestBody com.hms.Backend.admin.model.Bed room) {
        Optional<Ward> wardOpt = wardRepository.findById(wardId);
        if (wardOpt.isPresent()) {
            Ward ward = wardOpt.get();
            room.setWardId(ward.getId());
            room.setWardUnit(ward.getName());

              // Assign department details from ward
              room.setDepartmentId(ward.getDepartmentId());
              if (ward.getDepartmentId() != null) {
                  departmentRepository.findById(ward.getDepartmentId()).ifPresent(dept -> {
                      room.setDepartment(dept.getName());
                      room.setDepartmentCategory(dept.getType());
                  });
              } else {
                  room.setDepartment("Unassigned");
                  room.setDepartmentCategory("Unassigned");
              }
            if (room.getStatus() == null) room.setStatus("Available");
            if (room.getRoomCategory() == null) room.setRoomCategory("Inpatient");
            if (room.getRoomType() == null) room.setRoomType("General");
            
            // Auto increment bed number if not provided
            if (room.getBedNumber() <= 0) {
                room.setBedNumber(wardService.getNextRoomNumberForWard(ward.getName()));
            }

            // GLOBAL DUPLICATE VALIDATION
                            if (room.getRoomCategory() != null && !room.getRoomCategory().equalsIgnoreCase("Inpatient") && !room.getRoomCategory().equalsIgnoreCase("ICU")) {
                    if (room.getFloor() != null && !room.getFloor().trim().isEmpty()) {
                        if (!String.valueOf(room.getBedNumber()).startsWith(room.getFloor().trim())) {
                            return ResponseEntity.badRequest().body(java.util.Map.of("message", "Room number must start with the floor number."));
                        }
                    }
                }

                if (!physicalRoomNumberValidator.isRoomNumberAvailable(room.getBedNumber(), null, null)) {
                return ResponseEntity.badRequest().body(java.util.Map.of("message", "Room number already exists in the hospital."));
            }
            
            com.hms.Backend.admin.model.Bed savedBed = bedRepository.save(room);
            
            // Update capacity
            ward.setCapacity(ward.getCapacity() + 1);
            wardRepository.save(ward);
            
            return ResponseEntity.ok(savedBed);
        }
        return ResponseEntity.notFound().build();
    }

    @PutMapping("/{wardId}/rooms/{roomId}")
    public ResponseEntity<?> updateRoom(@PathVariable Long wardId, @PathVariable Long roomId, @RequestBody com.hms.Backend.admin.model.Bed roomDetails) {
        return bedRepository.findById(roomId)
                .map(room -> {
                    if (!physicalRoomNumberValidator.isRoomNumberAvailable(roomDetails.getBedNumber(), roomId, null)) {
                        return ResponseEntity.badRequest().body(java.util.Map.of("message", "Room number already exists in the hospital."));
                    }
                    room.setBedNumber(roomDetails.getBedNumber());
                    room.setRoomCategory(roomDetails.getRoomCategory());
                    room.setRoomType(roomDetails.getRoomType());
                    room.setStatus(roomDetails.getStatus());
                    return ResponseEntity.ok(bedRepository.save(room));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{wardId}/rooms/{roomId}/status")
    public ResponseEntity<com.hms.Backend.admin.model.Bed> updateRoomStatus(@PathVariable Long wardId, @PathVariable Long roomId, @RequestBody java.util.Map<String, String> payload) {
        return bedRepository.findById(roomId)
                .map(room -> {
                    room.setStatus(payload.get("status"));
                    return ResponseEntity.ok(bedRepository.save(room));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}


