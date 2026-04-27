package com.hms.Backend.receptionist.controller;

import com.hms.Backend.admin.dto.ReceptionistDto;
import com.hms.Backend.receptionist.service.SettingsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/receptionist")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class SettingsController {

    private final SettingsService settingsService;

    @GetMapping("/profile")
    public ResponseEntity<ReceptionistDto> getProfile() {
        return ResponseEntity.ok(settingsService.getCurrentlyLoggedInReceptionistProfile());
    }

    @PutMapping("/profile")
    public ResponseEntity<ReceptionistDto> updateProfile(@RequestBody ReceptionistDto dto) {
        return ResponseEntity.ok(settingsService.updateCurrentlyLoggedInReceptionistProfile(dto));
    }
}
