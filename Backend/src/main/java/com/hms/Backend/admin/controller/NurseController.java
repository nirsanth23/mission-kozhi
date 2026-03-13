package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.NurseDto;
import com.hms.Backend.admin.service.NurseService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/api/admin/nurses")
@RequiredArgsConstructor
public class NurseController {

  private final NurseService nurseService;

  @GetMapping
  public ResponseEntity<List<NurseDto>> getAllNurses(
      @RequestParam(value = "search", required = false) String search) {
    List<NurseDto> nurses = nurseService.getAllNurses(search);
    return ResponseEntity.ok(nurses);
  }
}
