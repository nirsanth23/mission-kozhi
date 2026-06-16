package com.hms.Backend.config;

import java.time.LocalDate;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import com.hms.Backend.admin.model.BloodUnit;
import com.hms.Backend.admin.repository.BloodUnitRepository;
import com.hms.Backend.admin.service.BloodDonorService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@RequiredArgsConstructor
@Slf4j
public class AdminBloodUnitSeeder implements CommandLineRunner {

    private final BloodUnitRepository repository;
    private final BloodDonorService donorService;

    @Override
    public void run(String... args) {
        log.info("Blood unit database seeding skipped. Keeping table clean.");
        log.info("Seeding blood donors if empty...");
        donorService.seedDonors();
    }
}
