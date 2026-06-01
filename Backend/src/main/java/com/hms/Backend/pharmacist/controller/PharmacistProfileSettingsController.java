package com.hms.Backend.pharmacist.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.pharmacist.dto.PharmacistProfileSettingsDto;
import com.hms.Backend.pharmacist.service.PharmacistProfileSettingsService;

@RestController
@RequestMapping("/api/pharmacist/profile")
public class PharmacistProfileSettingsController {

    private final PharmacistProfileSettingsService pharmacistProfileSettingsService;

    public PharmacistProfileSettingsController(PharmacistProfileSettingsService pharmacistProfileSettingsService) {
        this.pharmacistProfileSettingsService = pharmacistProfileSettingsService;
    }

    @GetMapping
    public ResponseEntity<PharmacistProfileSettingsDto> getCurrentProfile() {
        return ResponseEntity.ok(pharmacistProfileSettingsService.getCurrentProfile());
    }

    @PutMapping
    public ResponseEntity<PharmacistProfileSettingsDto> updateCurrentProfile(
            @RequestBody PharmacistProfileSettingsDto payload
    ) {
        return ResponseEntity.ok(pharmacistProfileSettingsService.updateCurrentProfile(payload));
    }

    @PutMapping("/preferences")
    public ResponseEntity<PharmacistProfileSettingsDto> updateCurrentPreferences(
            @RequestBody PharmacistProfileSettingsDto payload
    ) {
        return ResponseEntity.ok(pharmacistProfileSettingsService.updateCurrentPreferences(payload));
    }
}
