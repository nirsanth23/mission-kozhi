package com.hms.Backend.receptionist.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import com.hms.Backend.receptionist.repository.InpatientRepository;

@Component
public class InpatientDataSeeder implements CommandLineRunner {

    @Autowired
    private InpatientRepository repository;

    @Override
    public void run(String... args) throws Exception {
        // Table cleared. Seeding/Cleanup logic disabled to allow for real data.
    }
}
