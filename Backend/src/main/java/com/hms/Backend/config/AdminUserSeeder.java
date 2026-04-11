package com.hms.Backend.config;

import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
@RequiredArgsConstructor
@Slf4j
public class AdminUserSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        Optional<User> adminOpt = userRepository.findByUsername("admin");
        
        User admin;
        if (adminOpt.isEmpty()) {
            log.info("Seeding new default admin user...");
            admin = new User();
            admin.setUsername("admin");
        } else {
            log.info("Updating existing admin user credentials to ensure 'admin/admin' works...");
            admin = adminOpt.get();
        }

        admin.setPassword(passwordEncoder.encode("admin"));
        admin.setRole("ADMIN");
        admin.setFullName("System Administrator");
        admin.setEnabled(true);
        userRepository.save(admin);
        log.info("Admin user 'admin/admin' is now ready.");
    }
}
