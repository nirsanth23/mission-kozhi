package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.PharmacistDto;
import com.hms.Backend.admin.service.PharmacistService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/api/admin/pharmacists")
@RequiredArgsConstructor
public class PharmacistController {

  private final PharmacistService pharmacistService;

  @GetMapping
  public ResponseEntity<List<PharmacistDto>> getAllPharmacists(
      @RequestParam(value = "search", required = false) String search) {
    List<PharmacistDto> pharmacists = pharmacistService.getAllPharmacists(search);
    return ResponseEntity.ok(pharmacists);
  }
}
