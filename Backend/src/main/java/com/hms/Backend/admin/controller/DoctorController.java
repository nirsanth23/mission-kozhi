package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.DoctorDto;
import com.hms.Backend.admin.service.DoctorService;
import lombok.extern.slf4j.Slf4j;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/doctors")
@RequiredArgsConstructor
@Slf4j
public class DoctorController {

  private final DoctorService doctorService;

  // GET /api/doctors/specializations -> returns list of strings
  @GetMapping("/specializations")
  public ResponseEntity<List<String>> getSpecializations() {
    log.info("Received request to fetch all doctor specializations");
    return ResponseEntity.ok(doctorService.getSpecializations());
  }

  // GET /api/doctors -> returns all doctors
  // GET /api/doctors?search=x -> returns doctors matching the search term
  @GetMapping
  public ResponseEntity<List<DoctorDto>> getAllDoctors(
      @RequestParam(required = false) String search) {
    log.info("Received request to fetch all doctors (search: {})", search);
    return ResponseEntity.ok(doctorService.getAllDoctors(search));
  }

  // GET /api/doctors/{id} -> returns a single doctor
  @GetMapping("/{id}")
  public ResponseEntity<?> getDoctorById(@PathVariable Long id) {
    log.info("Received request to fetch doctor with id: {}", id);
    try {
      return ResponseEntity.ok(doctorService.getDoctorById(id));
    } catch (RuntimeException e) {
      return ResponseEntity.status(404).body(Map.of("message", e.getMessage()));
    }
  }

  // POST /api/doctors -> creates a new doctor, returns the saved doctor
  @PostMapping
  public ResponseEntity<DoctorDto> addDoctor(@Valid @RequestBody DoctorDto dto) {
    return ResponseEntity.ok(doctorService.addDoctor(dto));
  }

  // PUT /api/doctors/{id} -> updates an existing doctor by ID
  @PutMapping("/{id}")
  public ResponseEntity<?> updateDoctor(
      @PathVariable Long id,
      @Valid @RequestBody DoctorDto dto) {
    try {
      return ResponseEntity.ok(doctorService.updateDoctor(id, dto));
    } catch (RuntimeException e) {
      return ResponseEntity.status(404).body(Map.of("message", e.getMessage()));
    }
  }

  // DELETE /api/doctors/{id} -> deletes a doctor by ID
  @DeleteMapping("/{id}")
  public ResponseEntity<?> deleteDoctor(@PathVariable Long id) {
    try {
      doctorService.deleteDoctor(id);
      return ResponseEntity.ok(Map.of("message", "Doctor deleted successfully"));
    } catch (RuntimeException e) {
      return ResponseEntity.status(404).body(Map.of("message", e.getMessage()));
    }
  }
}

