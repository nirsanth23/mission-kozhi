package com.hms.Backend.config;

import com.hms.Backend.admin.model.Surgery;
import com.hms.Backend.admin.repository.SurgeryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.LocalDateTime;
import java.util.ArrayList;

@Component
@Order(10)
public class SurgerySeeder implements CommandLineRunner {

    private final SurgeryRepository surgeryRepository;

    @Autowired
    public SurgerySeeder(SurgeryRepository surgeryRepository) {
        this.surgeryRepository = surgeryRepository;
    }

    @Override
    public void run(String... args) throws Exception {
        // Initialize clean state - no mock surgeries seeded for a fresh doctor portal experience
        if (surgeryRepository.count() == 0) {
            System.out.println("Surgery table initialized clean.");
        }
    }
}
