package com.hms.Backend.config;

import com.hms.Backend.admin.model.AdminServiceOtherPricing;
import com.hms.Backend.admin.model.AdminServiceLabNursePricingSection;
import com.hms.Backend.admin.model.enums.PricingCategory;
import com.hms.Backend.admin.repository.AdminServiceOtherPricingRepository;
import com.hms.Backend.admin.repository.AdminServiceLabNursePricingSectionRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@Component
@Order(15)
@lombok.RequiredArgsConstructor
public class OtherPricingSeeder implements CommandLineRunner {

    private final AdminServiceOtherPricingRepository pricingRepository;
    private final AdminServiceLabNursePricingSectionRepository sectionRepository;

    @Override
    public void run(String... args) {
        if (pricingRepository.count() > 0) {
            return;
        }

        System.out.println("Seeding Other Services pricing...");

        seedSection("others", "Others", Arrays.asList(
            new ItemSeed("Hospital Fee", "500.00"),
            new ItemSeed("Registration Fee", "200.00"),
            new ItemSeed("Ambulance Service", "2500.00")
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
            AdminServiceOtherPricing pricing = new AdminServiceOtherPricing();
            pricing.setSection(section);
            pricing.setItemName(ts.name());
            pricing.setCharge(new BigDecimal(ts.charge()));
            pricing.setStatus("Active");
            pricing.setDisplayOrder(order++);
            pricingRepository.save(pricing);
        }
    }

    private record ItemSeed(String name, String charge) {}
}
