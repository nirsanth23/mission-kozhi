package com.hms.Backend.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import com.hms.Backend.pharmacist.model.MedicineGroup;
import com.hms.Backend.pharmacist.repository.MedicineGroupRepository;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@RequiredArgsConstructor
@Slf4j
public class MedicineGroupSeeder implements CommandLineRunner {

    private final MedicineGroupRepository groupRepository;
    private final MedicineRepository medicineRepository;

    @Override
    public void run(String... args) {
        if (groupRepository.count() == 0) {
            log.info("Seeding default medicine groups...");
            
            MedicineGroup g1 = new MedicineGroup();
            g1.setGroupName("Antibiotics");
            g1.setDescription("Medicines that destroy or inhibit the growth of microorganisms.");
            groupRepository.save(g1);

            MedicineGroup g2 = new MedicineGroup();
            g2.setGroupName("Analgesics");
            g2.setDescription("Medicines used to achieve relief from pain.");
            groupRepository.save(g2);

            MedicineGroup g3 = new MedicineGroup();
            g3.setGroupName("Antihistamines");
            g3.setDescription("Medicines used to treat allergy symptoms.");
            groupRepository.save(g3);

            MedicineGroup g4 = new MedicineGroup();
            g4.setGroupName("Cardiovascular");
            g4.setDescription("Medicines used to treat heart conditions.");
            groupRepository.save(g4);
            
            log.info("Default medicine groups seeded successfully.");
        } else {
            log.info("Medicine groups already exist. Skipping seeding.");
        }

        if (medicineRepository.count() == 0) {
            log.info("Seeding default medicines...");
            
            Medicine m1 = new Medicine();
            m1.setSku("MED-001");
            m1.setName("Amoxicillin");
            m1.setGroup("Antibiotics");
            m1.setManufacturer("GSK");
            m1.setDosageForm("Capsule");
            m1.setStrength("500mg");
            m1.setPrice(new java.math.BigDecimal("12.50"));
            m1.setContractPrice(new java.math.BigDecimal("10.00"));
            m1.setLastUpdated(java.time.LocalDateTime.parse("2026-06-01T12:00:00"));
            m1.setHowToUse("Take with food every 8 hours.");
            m1.setSideEffects("Nausea, diarrhea.");
            medicineRepository.save(m1);

            Medicine m2 = new Medicine();
            m2.setSku("MED-002");
            m2.setName("Paracetamol");
            m2.setGroup("Analgesics");
            m2.setManufacturer("Panadol");
            m2.setDosageForm("Tablet");
            m2.setStrength("500mg");
            m2.setPrice(new java.math.BigDecimal("3.20"));
            m2.setContractPrice(new java.math.BigDecimal("2.50"));
            m2.setLastUpdated(java.time.LocalDateTime.parse("2026-06-01T12:00:00"));
            m2.setHowToUse("Take 1-2 tablets every 4-6 hours as needed.");
            m2.setSideEffects("Liver damage if overdosed.");
            medicineRepository.save(m2);

            Medicine m3 = new Medicine();
            m3.setSku("MED-003");
            m3.setName("Cetirizine");
            m3.setGroup("Antihistamines");
            m3.setManufacturer("Zyrtec");
            m3.setDosageForm("Tablet");
            m3.setStrength("10mg");
            m3.setPrice(new java.math.BigDecimal("8.00"));
            m3.setContractPrice(new java.math.BigDecimal("6.00"));
            m3.setLastUpdated(java.time.LocalDateTime.parse("2026-06-01T12:00:00"));
            m3.setHowToUse("Take 1 tablet daily before bed.");
            m3.setSideEffects("Drowsiness.");
            medicineRepository.save(m3);
            
            log.info("Default medicines seeded successfully.");
        } else {
            log.info("Medicines already exist. Skipping seeding.");
        }
    }
}
