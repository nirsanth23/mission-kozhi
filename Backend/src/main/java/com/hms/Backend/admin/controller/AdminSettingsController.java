package com.hms.Backend.admin.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.AdminSettings;
import com.hms.Backend.admin.repository.AdminSettingsRepository;

@RestController
@RequestMapping("/api/admin/settings")
public class AdminSettingsController {

    private final AdminSettingsRepository settingsRepository;
    private static final Long SETTINGS_ID = 1L;

    public AdminSettingsController(AdminSettingsRepository settingsRepository) {
        this.settingsRepository = settingsRepository;
    }

    @GetMapping
    public AdminSettings getSettings() {
        return settingsRepository.findById(SETTINGS_ID)
                .orElseGet(() -> settingsRepository.save(new AdminSettings()));
    }

    @PutMapping
    public AdminSettings updateSettings(@RequestBody AdminSettings newSettings) {
        newSettings.setId(SETTINGS_ID);
        return settingsRepository.save(newSettings);
    }
}
