package com.hms.Backend.config;

import com.hms.Backend.doctor.model.BloodTransfusionRequest;
import com.hms.Backend.doctor.repository.BloodTransfusionRequestRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Optional;

@Component
@RequiredArgsConstructor
@Slf4j
public class BloodTransfusionRequestSeeder implements CommandLineRunner {

    private final BloodTransfusionRequestRepository repository;
    private final PatientRegistrationRepository patientRegistrationRepository;
    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) {
        try {
            jdbcTemplate.execute("DROP TABLE IF EXISTS blood_transfusion_requests");
            log.info("Dropped legacy table blood_transfusion_requests");
        } catch (Exception e) {
            log.warn("Could not drop legacy table: {}", e.getMessage());
        }

        if (repository.count() == 0) {
            log.info("Seeding default blood transfusion requests...");

            // Ensure our default patients exist in PatientRegistration
            ensurePatientExists("HMS1", "Mark Stevens", "111111111111");
            ensurePatientExists("HMS2", "Karen Lee", "222222222222");
            ensurePatientExists("HMS3", "Robert J.", "333333333333");

            BloodTransfusionRequest r1 = new BloodTransfusionRequest();
            r1.setPatientId("HMS1");
            r1.setPatientName("Mark Stevens");
            r1.setBloodGroup("B-");
            r1.setUnits(2);
            r1.setUrgency("Emergency");
            r1.setStatus("Pending");
            r1.setCreatedAt(LocalDateTime.now().minusHours(2));
            repository.save(r1);

            BloodTransfusionRequest r2 = new BloodTransfusionRequest();
            r2.setPatientId("HMS2");
            r2.setPatientName("Karen Lee");
            r2.setBloodGroup("O+");
            r2.setUnits(1);
            r2.setUrgency("Scheduled");
            r2.setStatus("Pending");
            r2.setCreatedAt(LocalDateTime.now().minusHours(1));
            repository.save(r2);

            BloodTransfusionRequest r3 = new BloodTransfusionRequest();
            r3.setPatientId("HMS3");
            r3.setPatientName("Robert J.");
            r3.setBloodGroup("A+");
            r3.setUnits(3);
            r3.setUrgency("Urgent");
            r3.setStatus("Pending");
            r3.setCreatedAt(LocalDateTime.now().minusMinutes(30));
            repository.save(r3);

            log.info("Default blood transfusion requests seeded successfully.");
        } else {
            log.info("Blood transfusion requests already exist in database. Skipping seeding.");
        }
    }

    private void ensurePatientExists(String patientId, String name, String nic) {
        Optional<PatientRegistration> existing = patientRegistrationRepository.findByPatientId(patientId);
        if (existing.isEmpty()) {
            PatientRegistration pr = new PatientRegistration();
            pr.setPatientId(patientId);
            pr.setName(name);
            pr.setNic(nic);
            pr.setAge(35);
            pr.setGender("Male");
            pr.setEmail(name.toLowerCase().replaceAll("[^a-z0-9]", "") + "@example.com");
            pr.setMobileNumber("0771234567");
            patientRegistrationRepository.save(pr);
            log.info("Seeded registration for patient: {} ({})", name, patientId);
        }
    }
}
