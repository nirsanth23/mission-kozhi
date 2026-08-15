package com.hms.Backend.config;

import java.util.Optional;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@RequiredArgsConstructor
@Slf4j
public class AdminUserSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        Optional<User> adminOpt = userRepository.findByUsername("HMS-ADMIN");
        
        if (adminOpt.isEmpty()) {
            log.info("Seeding new default admin user...");
            User admin = new User();
            admin.setUsername("HMS-ADMIN");
            admin.setPassword(passwordEncoder.encode("admin"));
            admin.setRole("ADMIN");
            admin.setFullName("System Administrator");
            admin.setEnabled(true);
            userRepository.save(admin);
            log.info("Default admin user 'HMS-ADMIN/admin' created.");
        } else {
            log.info("Admin user already exists. Skipping seeding to prevent credential override.");
        }
    }
}
