package com.hms.Backend.config;

import com.hms.Backend.doctor.model.TherapyPlan;
import com.hms.Backend.doctor.repository.TherapyPlanRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class TherapyPlanSeeder implements CommandLineRunner {

    private final TherapyPlanRepository therapyPlanRepository;
    private final PatientRegistrationRepository patientRegistrationRepository;

    @Override
    public void run(String... args) {
        if (therapyPlanRepository.count() == 0) {
            log.info("Checking for registered patients to seed therapy plans...");
            List<PatientRegistration> patients = patientRegistrationRepository.findAll();

            if (patients.isEmpty()) {
                log.info("No registered patients found. Skipping therapy plan seeding.");
                return;
            }

            log.info("Seeding default therapy plans...");
            
            // Seed plan 1
            PatientRegistration p1 = patients.get(0);
            TherapyPlan tp1 = new TherapyPlan();
            tp1.setPatientCode(p1.getPatientId());
            tp1.setPatientName(p1.getName());
            tp1.setDoctorCode("HMS-DOC-002");
            tp1.setDiagnosis("ACL Reconstruction Recovery");
            tp1.setTherapyType("Manual Therapy");
            tp1.setFrequency(3);
            tp1.setStartDate(LocalDate.now().minusWeeks(4));
            tp1.setEndDate(LocalDate.now().plusWeeks(8));
            tp1.setGoals("Pain Management, Range of Motion, Muscle Strengthening");
            tp1.setStatus("Active");
            tp1.setLastSession("Oct 24, 2026 10:30 AM");
            tp1.setCreatedAt(LocalDateTime.now().minusWeeks(4));
            therapyPlanRepository.save(tp1);

            // Seed plan 2 if there's a second patient
            if (patients.size() > 1) {
                PatientRegistration p2 = patients.get(1);
                TherapyPlan tp2 = new TherapyPlan();
                tp2.setPatientCode(p2.getPatientId());
                tp2.setPatientName(p2.getName());
                tp2.setDoctorCode("HMS-DOC-002");
                tp2.setDiagnosis("Herniated Disc (L4-L5) Management");
                tp2.setTherapyType("Exercise Therapy");
                tp2.setFrequency(2);
                tp2.setStartDate(LocalDate.now().minusWeeks(2));
                tp2.setEndDate(LocalDate.now().plusWeeks(6));
                tp2.setGoals("Core Stabilization, Flexibility Improvement");
                tp2.setStatus("Active");
                tp2.setLastSession("Oct 25, 2026 02:15 PM");
                tp2.setCreatedAt(LocalDateTime.now().minusWeeks(2));
                therapyPlanRepository.save(tp2);
            }

            log.info("Default therapy plans seeded successfully.");
        } else {
            log.info("Therapy plans already exist in database. Skipping seeding.");
        }
    }
}
