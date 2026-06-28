package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.AmbulanceVehicle;
import com.hms.Backend.admin.repository.AmbulanceVehicleRepository;
import com.hms.Backend.admin.service.AmbulanceService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin/ambulance/vehicles")
@CrossOrigin(origins = { "http://localhost:5173", "http://localhost:5174" })
public class AmbulanceVehicleController {

    private final AmbulanceVehicleRepository vehicleRepository;
    private final AmbulanceService ambulanceService;

    public AmbulanceVehicleController(AmbulanceVehicleRepository vehicleRepository, AmbulanceService ambulanceService) {
        this.vehicleRepository = vehicleRepository;
        this.ambulanceService = ambulanceService;
    }

    @GetMapping
    public List<AmbulanceVehicle> getAllVehicles(@RequestParam(required = false) String status) {
        if (status != null && !status.trim().isEmpty()) {
            return vehicleRepository.findByStatus(status);
        }
        return vehicleRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<AmbulanceVehicle> getVehicleById(@PathVariable Long id) {
        return vehicleRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createVehicle(@RequestBody AmbulanceVehicle vehicle) {
        Optional<AmbulanceVehicle> existing = vehicleRepository.findByPlateNumber(vehicle.getPlateNumber());
        if (existing.isPresent()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Plate number already exists");
            return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(vehicleRepository.save(vehicle));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateVehicle(@PathVariable Long id, @RequestBody AmbulanceVehicle vehicleDetails) {
        return vehicleRepository.findById(id)
                .map(vehicle -> {
                    Optional<AmbulanceVehicle> existing = vehicleRepository.findByPlateNumber(vehicleDetails.getPlateNumber());
                    if (existing.isPresent() && !existing.get().getId().equals(id)) {
                        Map<String, String> error = new HashMap<>();
                        error.put("error", "Plate number already exists");
                        return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
                    }
                    vehicle.setPlateNumber(vehicleDetails.getPlateNumber());
                    vehicle.setVehicleType(vehicleDetails.getVehicleType());
                    vehicle.setModel(vehicleDetails.getModel());
                    vehicle.setCapacity(vehicleDetails.getCapacity());
                    if (vehicleDetails.getImageUrl() != null) {
                        vehicle.setImageUrl(vehicleDetails.getImageUrl());
                    }
                    vehicle.setStatus(vehicleDetails.getStatus());
                    vehicle.setFitnessCertExpiry(vehicleDetails.getFitnessCertExpiry());
                    vehicle.setInsuranceExpiry(vehicleDetails.getInsuranceExpiry());
                    vehicle.setLastServiceDate(vehicleDetails.getLastServiceDate());
                    return ResponseEntity.ok((Object) vehicleRepository.save(vehicle));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteVehicle(@PathVariable Long id) {
        return vehicleRepository.findById(id)
                .map(vehicle -> {
                    vehicleRepository.delete(vehicle);
                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/available")
    public List<AmbulanceVehicle> getAvailableVehicles(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime startTime,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime endTime
    ) {
        return ambulanceService.getAvailableVehicles(date, startTime, endTime);
    }
}
