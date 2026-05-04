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
    // API endpoints for the Receptionist to manage their profile settings.

    private final SettingsService settingsService;

    // Get the profile info (name, ID, phone, etc.) for the user currently using the system.
    @GetMapping("/profile")
    public ResponseEntity<ReceptionistDto> getProfile() {
        return ResponseEntity.ok(settingsService.getCurrentlyLoggedInReceptionistProfile());
    }

    // Let the receptionist update their phone number or profile picture.
    @PutMapping("/profile")
    public ResponseEntity<ReceptionistDto> updateProfile(@RequestBody ReceptionistDto dto) {
        return ResponseEntity.ok(settingsService.updateCurrentlyLoggedInReceptionistProfile(dto));
    }
}
