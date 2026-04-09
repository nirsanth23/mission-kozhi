package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.LabTechnicianDto;
import com.hms.Backend.admin.service.LabTechnicianService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/api/admin/lab-technicians")
@RequiredArgsConstructor
public class LabTechnicianController {

  private final LabTechnicianService labTechnicianService;

  @GetMapping
  public ResponseEntity<List<LabTechnicianDto>> getAllLabTechnicians(
      @RequestParam(value = "search", required = false) String search) {
    List<LabTechnicianDto> labTechs = labTechnicianService.getAllLabTechnicians(search);
    return ResponseEntity.ok(labTechs);
  }
}
