package com.hms.Backend.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import com.hms.Backend.admin.model.AdminSettings;
import com.hms.Backend.admin.repository.AdminSettingsRepository;

import lombok.extern.slf4j.Slf4j;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@Slf4j
public class AdminSettingsSeeder implements CommandLineRunner {

    private final AdminSettingsRepository settingsRepository;

    public AdminSettingsSeeder(AdminSettingsRepository settingsRepository) {
        this.settingsRepository = settingsRepository;
    }

    @Override
    public void run(String... args) {
        if (settingsRepository.count() == 0) {
            AdminSettings defaultSettings = new AdminSettings(
                "City General Hospital",
                "support@cityhospital.com",
                "+1-202-555-0123",
                "UTC+5:30"
            );
            settingsRepository.save(defaultSettings);
            log.info("Default Admin Settings seeded.");
        }
    }
}
