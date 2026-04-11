package com.hms.Backend.receptionist.service;

import java.math.BigDecimal;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Component;

import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.InpatientRepository;

@Component
public class InpatientDataSeeder implements CommandLineRunner {

    @Autowired
    private InpatientRepository repository;

    @Override
    public void run(String... args) throws Exception {
        try {
            if (repository.count() == 0) {
            System.out.println("Seeding initial Inpatients data...");

            Object[][] staticData = {
                {"HMS18", "Nirsanth", "Symptoms for Dengue", "02", "11", "2026-03-26", "2026-03-26"},
                {"HMS12", "Harikeshan", "Observation after surgery", "02", "23", "2026-03-26", "2026-03-26"},
                {"HMS09", "Krishnamoorthy", "Wound care and dressing", "01", "24", "2026-03-26", "2026-03-26"},
                {"HMS08", "Raveedramoorthy", "Wound care and dressing", "04", "16", "2026-03-26", "2026-03-26"},
                {"HMS02", "Arulanantharasa", "Symptoms for Dengue", "03", "18", "2026-03-26", "2026-03-26"},
                {"HMS238", "Nirukshith", "Observation after surgery", "03", "13", "2026-03-26", "2026-03-26"},
                {"HMS223", "Janakan", "Wound care and dressing", "02", "09", "2026-03-26", "2026-03-26"},
                {"HMS167", "Vibhushan", "Wound care and dressing", "01", "05", "2026-03-26", "2026-03-26"},
                {"HMS129", "Sharanen", "Symptoms for Dengue", "02", "15", "2026-03-26", "2026-03-26"},
                {"HMS48", "Ganeshan", "Observation after surgery", "02", "02", "2026-03-26", "2026-03-26"}
            };

            for (Object[] row : staticData) {
                Inpatient inp = new Inpatient();
                inp.setPatientId((String) row[0]);
                inp.setPatientName((String) row[1]);
                inp.setDiagnosis((String) row[2]);
                inp.setWard((String) row[3]);
                inp.setRoom((String) row[4]);
                inp.setAdmissionDate((String) row[5]);
                inp.setDischargeDate((String) row[6]);
                inp.setPaymentStatus("Pending");
                inp.setTotalAmount(BigDecimal.ZERO);
                
                repository.save(inp);
            }

                System.out.println("Inpatient static data seeded perfectly!");
            }
        } catch (DataAccessException ex) {
            System.out.println("Skipping Inpatient seeding until schema migration completes: " + ex.getMessage());
        }
    }
}
