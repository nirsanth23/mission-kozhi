package com.hms.Backend.config;

import com.hms.Backend.admin.model.Surgery;
import com.hms.Backend.admin.repository.SurgeryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.List;

@Component
@Order(10) // Ensure this runs after doctors and beds are seeded if needed
public class SurgerySeeder implements CommandLineRunner {

    private final SurgeryRepository surgeryRepository;

    @Autowired
    public SurgerySeeder(SurgeryRepository surgeryRepository) {
        this.surgeryRepository = surgeryRepository;
    }

    @Override
    public void run(String... args) throws Exception {
        if (surgeryRepository.count() == 0) {
            LocalDate today = LocalDate.now();

            List<Surgery> surgeries = Arrays.asList(
                    new Surgery(null, "OT 01", "CABG – Dr. Smith", "Dr. James Wilson", "John Doe", "HMS-PAT-001", today, LocalTime.of(8, 0), LocalTime.of(10, 30), "scheduled", "Scheduled", "2 Units A+", null, null, null),
                    new Surgery(null, "OT 01", "Aortic Valve", "Dr. James Wilson", "Jane Smith", "HMS-PAT-002", today, LocalTime.of(11, 0), LocalTime.of(12, 30), "scheduled", "Scheduled", null, null, null, null),
                    new Surgery(null, "OT 02", "EMERGENCY – Trauma", "Dr. Elena Rodriguez", "Unknown", "HMS-PAT-003", today, LocalTime.of(9, 15), LocalTime.of(12, 45), "emergency", "In Progress", "4 Units O-", null, null, null),
                    new Surgery(null, "OT 03", "Hip Replacement", "Dr. Michael Chen", "Bob Johnson", "HMS-PAT-004", today, LocalTime.of(14, 0), LocalTime.of(16, 30), "scheduled", "Scheduled", null, null, null, null)
            );

            surgeryRepository.saveAll(surgeries);
            System.out.println("Surgeries seeded successfully.");
        }
    }
}
