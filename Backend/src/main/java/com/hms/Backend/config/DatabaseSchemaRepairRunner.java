package com.hms.Backend.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.core.annotation.Order;
import org.springframework.core.Ordered;
import lombok.extern.slf4j.Slf4j;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@Slf4j
public class DatabaseSchemaRepairRunner implements CommandLineRunner {

    private final JdbcTemplate jdbcTemplate;

    public DatabaseSchemaRepairRunner(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {
        try {
            log.info("Altering hospital_profiles.logo_url column to TEXT type to support large base64 logos...");
            jdbcTemplate.execute("ALTER TABLE hospital_profiles ALTER COLUMN logo_url TYPE TEXT");
            log.info("Successfully altered column hospital_profiles.logo_url type to TEXT.");
            
            // Delete old seeded departments so they can be re-seeded with doctor and nurse count breakdowns
            jdbcTemplate.execute("DELETE FROM departments WHERE total_doctors IS NULL");

            log.info("Checking and adding nurse_type column to nurses table...");
            jdbcTemplate.execute("ALTER TABLE nurses ADD COLUMN IF NOT EXISTS nurse_type VARCHAR(255) DEFAULT 'Normal Nurse'");
            
            log.info("Ensuring legacy day_index is dropped from doctor_duty_ward table...");
            jdbcTemplate.execute("ALTER TABLE doctor_duty_ward DROP COLUMN IF EXISTS day_index");
            
            log.info("Checking and adding day column to doctor_duty_ward table...");
            jdbcTemplate.execute("ALTER TABLE doctor_duty_ward ADD COLUMN IF NOT EXISTS day VARCHAR(50)");

            // Restore any surgery status back to Scheduled if mistakenly marked Admitted
            jdbcTemplate.execute("UPDATE surgeries SET status = 'Scheduled' WHERE LOWER(status) = 'admitted'");

            // Auto-cancel past scheduled appointments
            String todayStr = java.time.LocalDate.now().toString();
            jdbcTemplate.execute("UPDATE appointments SET status = 'Cancelled' WHERE LOWER(status) = 'scheduled' AND appointment_date < '" + todayStr + "'");
            
        } catch (Exception e) {
            log.warn("Database repair alert: " + e.getMessage());
        }
    }
}
