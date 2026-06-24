package com.hms.Backend.config;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import com.hms.Backend.admin.model.InventoryItem;
import com.hms.Backend.admin.repository.InventoryItemRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@RequiredArgsConstructor
@Slf4j
public class AdminInventorySeeder implements CommandLineRunner {

    private final InventoryItemRepository repository;

    @Override
    public void run(String... args) {
        if (repository.count() == 0) {
            log.info("Seeding default admin inventory items...");

            InventoryItem item1 = new InventoryItem();
            item1.setName("Adrenaline Auto-Injector");
            item1.setSku("SKU: PHARM-001");
            item1.setCategory("Pharmacy");
            item1.setBatchId("BAT-99321");
            item1.setStock(45);
            item1.setUnit("Units");
            item1.setCost(new BigDecimal("124.00"));
            item1.setStatus("OPTIMAL");
            item1.setStorageLocation("Pharmacy Aisle A-1");
            item1.setExpirationDate(LocalDate.now().plusMonths(12));
            repository.save(item1);

            InventoryItem item2 = new InventoryItem();
            item2.setName("Surgical Mesh (Non-abs)");
            item2.setSku("SKU: CONS-442");
            item2.setCategory("Consumables");
            item2.setBatchId("BAT-88210");
            item2.setStock(12);
            item2.setUnit("Units");
            item2.setCost(new BigDecimal("85.50"));
            item2.setStatus("CRITICAL");
            item2.setStorageLocation("Central Depot Shelf B");
            item2.setExpirationDate(LocalDate.now().plusMonths(6));
            repository.save(item2);

            InventoryItem item3 = new InventoryItem();
            item3.setName("Distilled Water 5L");
            item3.setSku("SKU: LAB-102");
            item3.setCategory("Lab Supplies");
            item3.setBatchId("BAT-11622");
            item3.setStock(210);
            item3.setUnit("Units");
            item3.setCost(new BigDecimal("4.20"));
            item3.setStatus("LOW STOCK");
            item3.setStorageLocation("Lab Storage Shelf 3");
            item3.setExpirationDate(LocalDate.now().plusMonths(18));
            repository.save(item3);

            InventoryItem item4 = new InventoryItem();
            item4.setName("Infusion Pump G4");
            item4.setSku("SKU: EQUIP-088");
            item4.setCategory("Equipment");
            item4.setBatchId("SN-9921-X");
            item4.setStock(4);
            item4.setUnit("Units");
            item4.setCost(new BigDecimal("2450.00"));
            item4.setStatus("CRITICAL");
            item4.setStorageLocation("Equipment Room C");
            repository.save(item4);

            InventoryItem item5 = new InventoryItem();
            item5.setName("Nitrile Gloves Box/100");
            item5.setSku("SKU: CONS-012");
            item5.setCategory("Consumables");
            item5.setBatchId("BAT-44552");
            item5.setStock(850);
            item5.setUnit("Units");
            item5.setCost(new BigDecimal("18.00"));
            item5.setStatus("OPTIMAL");
            item5.setStorageLocation("Central Depot Shelf A");
            item5.setExpirationDate(LocalDate.now().plusMonths(24));
            repository.save(item5);

            log.info("Default admin inventory items seeded successfully.");
        } else {
            log.info("Admin inventory items already exist. Skipping seeding.");
        }
    }
}
