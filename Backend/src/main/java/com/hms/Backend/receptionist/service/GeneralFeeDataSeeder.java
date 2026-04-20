package com.hms.Backend.receptionist.service;

import java.math.BigDecimal;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Component;

import com.hms.Backend.receptionist.model.GeneralFee;
import com.hms.Backend.receptionist.repository.GeneralFeeRepository;

// @Component
public class GeneralFeeDataSeeder implements CommandLineRunner {

    @Autowired
    private GeneralFeeRepository repository;

    @Override
    public void run(String... args) throws Exception {
        try {
            if (repository.count() == 0) {
            System.out.println("Seeding GeneralFee static data...");

            Object[][] staticData = {
                {"INV18", "HMS18", "Nirsanth", "Dr. Thirumaran", "General OPD", "2026-03-26", "2500.00", "Paid"},
                {"INV12", "HMS12", "Harikeshan", "Dr. Geetha", "Neurology", "2026-01-18", "2000.00", "Paid"},
                {"INV09", "HMS09", "Krishnamoorthy", "Dr. Vijay", "Cardiology", "2026-03-26", "3000.00", "Paid"},
                {"INV08", "HMS08", "Raveedramoorthy", "Dr. Thirumaran", "General OPD", "2026-03-10", "2500.00", "Pending"},
                {"INV02", "HMS02", "Arulanantharasa", "Dr. Vijay", "General OPD", "2026-01-18", "2750.00", "Pending"},
                {"INV238", "HMS238", "Nirukshith", "Dr. Nirmal", "Cardiology", "2026-06-10", "2000.00", "Paid"},
                {"INV223", "HMS223", "Janakan", "Dr. Thirumaran", "Neurology", "2026-03-26", "2500.00", "Pending"},
                {"INV167", "HMS167", "Vibhushan", "Dr. Geetha", "Cardiology", "2026-04-19", "2500.00", "Paid"},
                {"INV129", "HMS129", "Sharanen", "Dr. Thirumaran", "General OPD", "2026-02-09", "2500.00", "Paid"},
                {"INV48", "HMS48", "Ganeshan", "Dr. Geetha", "General OPD", "2026-03-26", "2000.00", "Pending"}
            };

            for (Object[] row : staticData) {
                GeneralFee fee = new GeneralFee();
                fee.setInvoiceId((String) row[0]);
                fee.setPatientId((String) row[1]);
                fee.setPatientName((String) row[2]);
                fee.setDoctorName((String) row[3]);
                fee.setDepartment((String) row[4]);
                fee.setDate((String) row[5]);
                fee.setTotalAmount(new BigDecimal((String) row[6]));
                fee.setStatus((String) row[7]);
                repository.save(fee);
            }
            
                System.out.println("GeneralFee data seeded successfully!");
            }
        } catch (DataAccessException ex) {
            System.out.println("Skipping GeneralFee seeding until schema migration completes: " + ex.getMessage());
        }
    }
}
