package com.hms.Backend.admin.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.AdminSettings;

@RestController
@RequestMapping("/api/admin/settings")
public class AdminSettingsController {

    private AdminSettings settings = new AdminSettings();

    @GetMapping
    public AdminSettings getSettings() {
        return settings;
    }

    @PutMapping
    public AdminSettings updateSettings(@RequestBody AdminSettings newSettings) {
        this.settings = newSettings;
        return this.settings;
    }
}
