package com.hms.Backend.config;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.hms.Backend.admin.model.AdminServiceLabNursePricingSection;
import com.hms.Backend.admin.model.AdminServiceLabPricing;
import com.hms.Backend.admin.repository.AdminServiceLabNursePricingSectionRepository;
import com.hms.Backend.admin.repository.AdminServiceLabPricingRepository;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@Order(10)
@lombok.RequiredArgsConstructor
public class LabPricingSeeder implements CommandLineRunner {

    private final AdminServiceLabPricingRepository pricingRepository;
    private final AdminServiceLabNursePricingSectionRepository sectionRepository;
    private final DoctorLabTestRepository doctorLabTestRepository;

    @Override
    public void run(String... args) {
        System.out.println("Checking and Seeding Lab Test pricing... current count: " + pricingRepository.count());

        // Hematology Lab
        seedSection("hematology-lab", "Hematology Lab", Arrays.asList(
            new TestSeed("CBC001", "Complete Blood Count (CBC)", "1500.00"),
            new TestSeed("HEM002", "Hemoglobin Test", "800.00"),
            new TestSeed("ESR003", "ESR (Erythrocyte Sedimentation Rate)", "1200.00"),
            new TestSeed("PLT004", "Platelet Count", "1000.00")
        ));

        // Biochemistry Lab
        seedSection("biochemistry-lab", "Biochemistry Lab", Arrays.asList(
            new TestSeed("FBS005", "Fasting Blood Sugar", "1200.00"),
            new TestSeed("LIP006", "Lipid Profile", "4500.00"),
            new TestSeed("LFT007", "Liver Function Test (LFT)", "5500.00"),
            new TestSeed("KFT008", "Renal (Kidney) Function Test", "5000.00"),
            new TestSeed("ELY009", "Electrolytes Test", "3500.00")
        ));

        // Microbiology Lab
        seedSection("microbiology-lab", "Microbiology Lab", Arrays.asList(
            new TestSeed("URC010", "Urine Culture", "3500.00"),
            new TestSeed("BLC011", "Blood Culture", "6500.00"),
            new TestSeed("STC012", "Stool Test", "1500.00"),
            new TestSeed("ABS013", "Antibiotic Sensitivity", "4500.00")
        ));

        // Immunology Lab
        seedSection("immunology-lab", "Immunology Lab", Arrays.asList(
            new TestSeed("DEN014", "Dengue Antibody Test", "3500.00"),
            new TestSeed("HIV015", "HIV Antibody Test", "3500.00"),
            new TestSeed("COV016", "COVID-19 PCR Test", "9500.00"),
            new TestSeed("HEP017", "Hepatitis B Surface Antigen", "2500.00")
        ));

        // Pathology Lab
        seedSection("pathology-lab", "Pathology Lab", Arrays.asList(
            new TestSeed("BIO018", "Biopsy Report", "8500.00"),
            new TestSeed("CAN019", "Cancer Detection Test", "9000.00"),
            new TestSeed("PAP020", "Pap Smear", "3500.00")
        ));

        System.out.println("Lab Test pricing seeding/update complete!");
    }
                
    private void seedSection(String key, String title, List<TestSeed> tests) {
        AdminServiceLabNursePricingSection section = sectionRepository.findBySectionKeyIgnoreCase(key)
                .orElseGet(() -> {
                    AdminServiceLabNursePricingSection s = new AdminServiceLabNursePricingSection();
                    s.setSectionKey(key);
                    s.setSectionTitle(title);
                    s.setUpdatedAt(LocalDateTime.now());
                    return sectionRepository.save(s);
                });

        int order = 1;
        for (TestSeed ts : tests) {
            // Find existing by test code or create new
            AdminServiceLabPricing pricing = pricingRepository.findByTestCodeIgnoreCase(ts.code())
                    .orElse(new AdminServiceLabPricing());

            pricing.setSection(section);
            pricing.setTestCode(ts.code());
            pricing.setItemName(ts.name());
            pricing.setCharge(new BigDecimal(ts.charge()));
            pricing.setStatus("Active");
            pricing.setDisplayOrder(order++);

            // Fetch metadata from DoctorLabTest table to ensure sync
            doctorLabTestRepository.findByTestCodeIgnoreCase(ts.code()).ifPresent(dt -> {
                pricing.setLabCategory(dt.getLabCategory());
                pricing.setSampleType(dt.getSampleType());
                pricing.setResultType(dt.getResultType());
            });

            pricingRepository.save(pricing);
        }
    }

    private record TestSeed(String code, String name, String charge) {}
}