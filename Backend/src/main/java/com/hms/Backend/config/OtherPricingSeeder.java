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
import com.hms.Backend.admin.model.AdminServiceOtherPricing;
import com.hms.Backend.admin.model.enums.PricingCategory;
import com.hms.Backend.admin.repository.AdminServiceLabNursePricingSectionRepository;
import com.hms.Backend.admin.repository.AdminServiceOtherPricingRepository;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@Order(15)
@lombok.RequiredArgsConstructor
@org.springframework.transaction.annotation.Transactional
public class OtherPricingSeeder implements CommandLineRunner {

    private final AdminServiceOtherPricingRepository pricingRepository;
    private final AdminServiceLabNursePricingSectionRepository sectionRepository;

    @Override
    @org.springframework.transaction.annotation.Transactional
    public void run(String... args) {
        System.out.println("Seeding Other Services pricing...");

        // Remove legacy duplicate section if present
        sectionRepository.findBySectionKeyIgnoreCase("hospital-related-fee").ifPresent(sec -> {
            pricingRepository.deleteBySectionSectionKeyIgnoreCase("hospital-related-fee");
            sectionRepository.deleteBySectionKeyIgnoreCase("hospital-related-fee");
        });

        seedSection("hospital-fee", "Hospital Fee", Arrays.asList(
                new ItemSeed("Hospital Fee", "550.00")
        ));

        seedSection("ward-room-charges", "Ward Room Charges", Arrays.asList(
                new ItemSeed("General Ward Room", "5000.00"),
                new ItemSeed("ICU Room", "10000.00"),
                new ItemSeed("Pediatric Ward Room", "6500.00"),
                new ItemSeed("Private AC Room", "15000.00"),
                new ItemSeed("Private Non-AC Room", "8000.00"),
                new ItemSeed("Maternity Ward", "7500.00"),
                new ItemSeed("Isolation Ward", "12000.00"),
                new ItemSeed("Emergency Observation", "3000.00")
        ));

        System.out.println("Other Services pricing seeded successfully!");
    }

    private void seedSection(String key, String title, List<ItemSeed> items) {
        AdminServiceLabNursePricingSection section = sectionRepository.findBySectionKeyIgnoreCase(key)
                .orElseGet(() -> {
                    AdminServiceLabNursePricingSection s = new AdminServiceLabNursePricingSection();
                    s.setSectionKey(key);
                    s.setSectionTitle(title);
                    s.setCategory(PricingCategory.OTHER);
                    s.setUpdatedAt(LocalDateTime.now());
                    return sectionRepository.save(s);
                });

        int order = 1;
        for (ItemSeed ts : items) {
            // Check if item already exists in this section to prevent duplicates
            boolean exists = pricingRepository.findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(key)
                    .stream()
                    .anyMatch(p -> p.getItemName().equalsIgnoreCase(ts.name()));
            
            if (!exists) {
                AdminServiceOtherPricing pricing = new AdminServiceOtherPricing();
                pricing.setSection(section);
                pricing.setItemName(ts.name());
                pricing.setCharge(new BigDecimal(ts.charge()));
                pricing.setStatus("Active");
                pricing.setDisplayOrder(order);
                pricingRepository.save(pricing);
            }
            order++;
        }
    }

    private record ItemSeed(String name, String charge) {
    }
}
