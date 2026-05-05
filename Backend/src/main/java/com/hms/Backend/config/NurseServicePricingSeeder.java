package com.hms.Backend.config;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.hms.Backend.admin.model.AdminServiceLabNursePricingSection;
import com.hms.Backend.admin.model.AdminServiceNursePricing;
import com.hms.Backend.admin.repository.AdminServiceLabNursePricingSectionRepository;
import com.hms.Backend.admin.repository.AdminServiceNursePricingRepository;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@Order(5)
public class NurseServicePricingSeeder implements CommandLineRunner {

    @Autowired
    private AdminServiceLabNursePricingSectionRepository sectionRepository;

    @Autowired
    private AdminServiceNursePricingRepository pricingRepository;

    @Override
    public void run(String... args) {
        String sectionKey = "nursing_services";

        AdminServiceLabNursePricingSection section;
        if (sectionRepository.existsBySectionKeyIgnoreCase(sectionKey)) {
            section = sectionRepository.findBySectionKeyIgnoreCase(sectionKey).get();
            // If items already exist, we can skip seeding to avoid duplicates
            if (!pricingRepository.findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(sectionKey).isEmpty()) {
                return;
            }
        } else {
            System.out.println("Seeding Nursing Services pricing...");
            section = new AdminServiceLabNursePricingSection();
            section.setSectionKey(sectionKey);
            section.setSectionTitle("Nursing Services");
            section.setUpdatedAt(LocalDateTime.now());
            section = sectionRepository.save(section);
        }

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
            AdminServiceNursePricing pricing = new AdminServiceNursePricing();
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
