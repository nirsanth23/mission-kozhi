package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.dto.DoctorDto;
import com.hms.Backend.doctor.service.DoctorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/doctors")
@CrossOrigin(origins = { "http://localhost:5173", "http://localhost:5174" })
@RequiredArgsConstructor
public class DoctorController {

  private final DoctorService doctorService;

  // GET /api/doctors -> returns all doctors
  // GET /api/doctors?search=x -> returns doctors matching the search term
  @GetMapping
  public ResponseEntity<List<DoctorDto>> getAllDoctors(
      @RequestParam(required = false) String search) {
    return ResponseEntity.ok(doctorService.getAllDoctors(search));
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
