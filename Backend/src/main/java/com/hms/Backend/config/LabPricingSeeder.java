package com.hms.Backend.config;

import com.hms.Backend.admin.model.AdminServiceLabPricing;
import com.hms.Backend.admin.model.AdminServiceLabNursePricingSection;
import com.hms.Backend.admin.repository.AdminServiceLabPricingRepository;
import com.hms.Backend.admin.repository.AdminServiceLabNursePricingSectionRepository;
import com.hms.Backend.lab.model.enums.LabCategory;
import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@Component
@Order(10)
public class LabPricingSeeder implements CommandLineRunner {

    private final AdminServiceLabPricingRepository pricingRepository;
    private final AdminServiceLabNursePricingSectionRepository sectionRepository;
    private final DoctorLabTestRepository doctorLabTestRepository;

    public LabPricingSeeder(
                AdminServiceLabPricingRepository pricingReposit
                AdminServiceLabNursePricingSectionRepository sectionReposit
                DoctorLabTestRepository doctorLabTestReposi    this.pricingRepository = pricingRepository;
        this.sectionRepository = sectionRepository;
        this.doctorLabTestRepository = doctorLabTestRepository;
    }

    @Override
    public void run(String... args) {
        System.out.println("Checking Lab Test pricing... count: " + pricingRepository.count());

        // --- Migration Phase: Update existing records with metadata from DoctorLabTest table ---
        if (pricingRepository.count() > 0) {
            System.out.println("Updating existing Lab pricing records with metadata...");
            List<AdminServiceLabPricing> allPricing = pricingRepository.findAll();
            for (AdminServiceLabPricing pricing : allPricing) {
                if (pricing.getLabCategory() == null && pricing.getTestCode() != null) {
                    doctorLabTestRepository.findByTestCodeIgnoreCase(pricing.getTestCode()).ifPresent(dt -> {
                        pricing.setLabCategory(dt.getLabCategory());
                        pricing.setSampleType(dt.getSampleType());
                        pricing.setResultType(dt.getResultType());
                        pricingRepository.save(pricing);
                    });
                }
            }
            System.out.println("Metadata migration complete.");
            return;
        }

        System.out.println("Seeding Lab Test pricing starting...");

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
            new TestSeed("LFT007", "Liver Function Test (LFT)", "5500.
                new TestSeed("KFT008", "Renal (Kidney) Function Test", "50
                    new TestSeed("ELY009", "Electrolytes Test", "350
                    
                            icrobiology LabseedSection("microbiology-lab", "Microbiology Lab", Arrays.asList(
            new TestSeed("URC010", "Urine Culture", "3500.00"),
            new TestSeed("BLC011", "Blood Culture", "6500.00"),
            new TestSeed("STC012", "Stool Test", "1500.00"),
                    new TestSeed("ABS013", "Antibiotic Sensitivity", "450
                    
                    
                    mmunology Lab
                    Section("immunology-lab", "Immunology Lab", Arrays    new TestSeed("HIV015", "HIV Antibody Test", "3500.00"),
            new TestSeed("COV016", "COVID-19 PCR Test", "9500.00"),
            new TestSeed("HEP017", "Hepatitis B Surface Antigen", "2500.00
                
                    
                    athology Lab
                    Section("pathology-lab", "Pathology Lab", Ar
                new TestSeed("CAN019", "Cancer Detection Test", "9000.00"),    new TestSeed("PAP020", "Pap Smear", "3500.00")
        ));
                
                em.out.println("Lab Test pricing seeded successfully!"
                    
                    ate void seedSection(String key, String title, List
                nServiceLabNursePricingSection section = sectionReposit
                .orElseGet(() -> {        AdminServiceLabNursePricingSection s = new AdminServ
                    s.setSectionKey(key);
                    s.setSectionTitle(title);
                    s.setUpdatedAt(LocalDateTime.now());        retu
                });
                
                order = 1;for (TestSeed ts : tests) {
            AdminServiceLabPricing pricing = new AdminServiceLabPricing();
            pricing.setSection(section);
                pricing.setTestCod
                    ing.setItemName(ts.name());
                    ing.setCharge(new Big
                    ing.setStatus("Active");
                        ing.setDis
                        
                    // Fetch metadata fro
                    orLabTestRepository.findB
                    pricing.setLabCategory(dt.getLabCate
                    pricing.setSampleType(dt.getSampl
                    pricing.setResultType(dt.getResultType());
            });

            pricingRepository.save(pricing);
        }
    }

    private record TestSeed(String code, String name, String charge) {}
}

    
    