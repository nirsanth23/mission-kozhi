package com.hms.Backend.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import lombok.extern.slf4j.Slf4j;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@Slf4j
public class MedicineGroupSeeder implements CommandLineRunner {

    @Override
    public void run(String... args) {
        log.info("MedicineGroupSeeder: Default seeding of medicines and groups is disabled.");
    }
}
