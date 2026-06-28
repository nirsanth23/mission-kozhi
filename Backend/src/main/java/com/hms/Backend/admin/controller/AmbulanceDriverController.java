package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.AmbulanceDriver;
import com.hms.Backend.admin.model.AmbulanceDriverShift;
import com.hms.Backend.admin.repository.AmbulanceDriverRepository;
import com.hms.Backend.admin.repository.AmbulanceDriverShiftRepository;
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
@CrossOrigin(origins = { "http://localhost:5173", "http://localhost:5174" })
public class AmbulanceDriverController {

    private final AmbulanceDriverRepository driverRepository;
    private final AmbulanceDriverShiftRepository shiftRepository;
    private final AmbulanceService ambulanceService;

    public AmbulanceDriverController(AmbulanceDriverRepository driverRepository,
                                     AmbulanceDriverShiftRepository shiftRepository,
                                     AmbulanceService ambulanceService) {
        this.driverRepository = driverRepository;
        this.shiftRepository = shiftRepository;
        this.ambulanceService = ambulanceService;
    }

    // --- Driver CRUD ---

    @GetMapping("/api/admin/ambulance/drivers")
    public List<AmbulanceDriver> getAllDrivers(@RequestParam(required = false) String status) {
        if (status != null && !status.trim().isEmpty()) {
            return driverRepository.findByStatus(status);
        }
        return driverRepository.findAll();
    }

    @GetMapping("/api/admin/ambulance/drivers/{id}")
    public ResponseEntity<AmbulanceDriver> getDriverById(@PathVariable Long id) {
        return driverRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/api/admin/ambulance/drivers")
    public ResponseEntity<?> createDriver(@RequestBody AmbulanceDriver driver) {
        Optional<AmbulanceDriver> existing = driverRepository.findByLicenseNumber(driver.getLicenseNumber());
        if (existing.isPresent()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Driver with this license number already exists");
            return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(driverRepository.save(driver));
    }

    @PutMapping("/api/admin/ambulance/drivers/{id}")
    public ResponseEntity<?> updateDriver(@PathVariable Long id, @RequestBody AmbulanceDriver driverDetails) {
        return driverRepository.findById(id)
                .map(driver -> {
                    Optional<AmbulanceDriver> existing = driverRepository.findByLicenseNumber(driverDetails.getLicenseNumber());
                    if (existing.isPresent() && !existing.get().getId().equals(id)) {
                        Map<String, String> error = new HashMap<>();
                        error.put("error", "Driver with this license number already exists");
                        return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
                    }
                    driver.setFullName(driverDetails.getFullName());
                    driver.setContactNumber(driverDetails.getContactNumber());
                    driver.setLicenseNumber(driverDetails.getLicenseNumber());
                    driver.setLicenseExpiry(driverDetails.getLicenseExpiry());
                    if (driverDetails.getLicenseDocUrl() != null) {
                        driver.setLicenseDocUrl(driverDetails.getLicenseDocUrl());
                    }
                    if (driverDetails.getProfileImageUrl() != null) {
                        driver.setProfileImageUrl(driverDetails.getProfileImageUrl());
                    }
                    driver.setStatus(driverDetails.getStatus());
                    return ResponseEntity.ok((Object) driverRepository.save(driver));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/api/admin/ambulance/drivers/{id}")
    public ResponseEntity<Void> deleteDriver(@PathVariable Long id) {
        return driverRepository.findById(id)
                .map(driver -> {
                    driverRepository.delete(driver);
                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/api/admin/ambulance/drivers/available")
    public List<AmbulanceDriver> getAvailableDrivers(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime startTime,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime endTime
    ) {
        return ambulanceService.getAvailableDrivers(date, startTime, endTime);
    }

    // --- Driver Shift Endpoints ---

    @GetMapping("/api/admin/ambulance/drivers/{driverId}/shifts")
    public List<AmbulanceDriverShift> getShiftsForDriver(@PathVariable Long driverId) {
        return shiftRepository.findByDriverId(driverId);
    }

    @PostMapping("/api/admin/ambulance/drivers/{driverId}/shifts")
    public ResponseEntity<?> createShift(@PathVariable Long driverId, @RequestBody AmbulanceDriverShift shift) {
        try {
            shift.setDriverId(driverId);
            return ResponseEntity.status(HttpStatus.CREATED).body(ambulanceService.saveShift(shift));
        } catch (IllegalStateException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    @PutMapping("/api/admin/ambulance/drivers/{driverId}/shifts/{shiftId}")
    public ResponseEntity<?> updateShift(@PathVariable Long driverId, @PathVariable Long shiftId, @RequestBody AmbulanceDriverShift shiftDetails) {
        try {
            shiftDetails.setDriverId(driverId);
            return ResponseEntity.ok(ambulanceService.updateShift(shiftId, shiftDetails));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalStateException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    @DeleteMapping("/api/admin/ambulance/drivers/{driverId}/shifts/{shiftId}")
    public ResponseEntity<Void> deleteShift(@PathVariable Long driverId, @PathVariable Long shiftId) {
        return shiftRepository.findById(shiftId)
                .map(shift -> {
                    shiftRepository.delete(shift);
                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/api/admin/ambulance/shifts")
    public List<AmbulanceDriverShift> getAllShiftsForDate(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return shiftRepository.findByShiftDate(date);
    }
}
