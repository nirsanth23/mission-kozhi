package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.ReceptionistDto;
import com.hms.Backend.admin.service.ReceptionistService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/api/admin/receptionists")
@RequiredArgsConstructor
public class ReceptionistController {

  private final ReceptionistService receptionistService;

  @GetMapping
  public ResponseEntity<List<ReceptionistDto>> getAllReceptionists(
      @RequestParam(value = "search", required = false) String search) {
    List<ReceptionistDto> receptionists = receptionistService.getAllReceptionists(search);
    return ResponseEntity.ok(receptionists);
  }
}
