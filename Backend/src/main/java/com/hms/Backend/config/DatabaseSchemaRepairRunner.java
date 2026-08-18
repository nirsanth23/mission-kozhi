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
            
            // Fix nurse shift times in admin_duty_schedule_shift: Morning Shift -> 12:00 AM - 12:00 PM, Night Shift -> 12:00 PM - 12:00 AM
            jdbcTemplate.execute("UPDATE admin_duty_schedule_shift SET start_time = '12:00 AM', end_time = '12:00 PM' WHERE (shift_label = 'Morning Shift' OR shift_label = 'Day Shift') AND (start_time = '06:00 AM' OR start_time = '6:00 AM')");
            jdbcTemplate.execute("UPDATE admin_duty_schedule_shift SET start_time = '12:00 PM', end_time = '12:00 AM' WHERE shift_label = 'Night Shift' AND (start_time = '06:00 PM' OR start_time = '6:00 PM')");

            // Clean up any test records
            jdbcTemplate.execute("DELETE FROM receptionist_inpatient_admission WHERE patient_id IN ('PX-99280', 'PX-99281', 'PX-99282', 'PX-99283', 'PX-99284', 'PX-99285', 'PX-99286', 'PX-99287', 'PX-99288', 'PX-99289')");
            
        } catch (Exception e) {
            log.warn("Database repair alert: " + e.getMessage());
        }
    }
}
