package com.hms.Backend.config;

import com.hms.Backend.admin.model.AdminServiceLabPricing;
import com.hms.Backend.admin.model.AdminServiceLabPricingSection;
import com.hms.Backend.admin.repository.AdminServiceLabPricingRepository;
import com.hms.Backend.admin.repository.AdminServiceLabPricingSectionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Component
@Order(5)
public class NurseServicePricingSeeder implements CommandLineRunner {

    @Autowired
    private AdminServiceLabPricingSectionRepository sectionRepository;

    @Autowired
    private AdminServiceLabPricingRepository pricingRepository;

    @Override
    public void run(String... args) {
        String sectionKey = "nursing_services";

        if (sectionRepository.existsBySectionKeyIgnoreCase(sectionKey)) {
            return; // Already seeded
        }

        System.out.println("Seeding Nursing Services pricing...");

        // Create the section
        AdminServiceLabPricingSection section = new AdminServiceLabPricingSection();
        section.setSectionKey(sectionKey);
        section.setSectionTitle("Nursing Services");
        section.setUpdatedAt(LocalDateTime.now());
        section = sectionRepository.save(section);

        // Seed nursing service prices
        String[][] services = {
                { "Nursing Round (per visit)", "500.00" },
                { "Injection (IM/IV)", "350.00" },
                { "IV Cannulation", "500.00" },
                { "Wound Dressing", "750.00" },
                { "Catheter Insertion", "1200.00" },
                { "Oxygen Therapy (per hour)", "400.00" },
                { "Nebulization", "300.00" },
                { "Blood Pressure Monitoring", "150.00" },
                { "Blood Sugar Test (Glucometer)", "200.00" },
                { "ECG Recording", "800.00" },
                { "Suture Removal", "500.00" },
                { "Enema", "600.00" },
                { "Sponge Bath", "400.00" },
        };

        int order = 1;
        for (String[] svc : services) {
            AdminServiceLabPricing pricing = new AdminServiceLabPricing();
            pricing.setSection(section);
            pricing.setItemName(svc[0]);
            pricing.setCharge(new BigDecimal(svc[1]));
            pricing.setStatus("Active");
            pricing.setDisplayOrder(order++);
            pricingRepository.save(pricing);
        }

        System.out.println("Nursing Services pricing seeded successfully!");
    }
}
