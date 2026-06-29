package com.hms.Backend.config;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import com.hms.Backend.admin.model.InventoryItem;
import com.hms.Backend.admin.repository.InventoryItemRepository;
import com.hms.Backend.admin.model.AdminInventoryMedicine;
import com.hms.Backend.admin.repository.AdminInventoryMedicineRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@RequiredArgsConstructor
@Slf4j
public class AdminInventorySeeder implements CommandLineRunner {

    private final InventoryItemRepository repository;
    private final AdminInventoryMedicineRepository adminMedRepository;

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
        }

        if (adminMedRepository.count() == 0) {
            log.info("Seeding default admin inventory medicines...");

            AdminInventoryMedicine m1 = new AdminInventoryMedicine();
            m1.setName("Amoxicillin 500mg");
            m1.setSku("ADM-MED-001");
            m1.setGroup("Antibiotics");
            m1.setManufacturer("GSK Pharmaceuticals");
            m1.setDosageForm("Capsule");
            m1.setStrength("500mg");
            m1.setPrice(new BigDecimal("15.00"));
            m1.setContractPrice(new BigDecimal("12.00"));
            m1.setStock(300);
            m1.setUnit("Units");
            m1.setBatchId("BAT-AMX-901");
            m1.setStorageLocation("Pharmacy Warehouse Rack A");
            m1.setExpirationDate(LocalDate.now().plusMonths(24));
            m1.setSupplier("PharmaCorp Logistics");
            m1.setRefrigerated(false);
            m1.setControlled(false);
            m1.setFlammable(false);
            m1.setHowToUse("Take 1 capsule orally every 8 hours.");
            m1.setSideEffects("Mild stomach upset, rash.");
            adminMedRepository.save(m1);

            AdminInventoryMedicine m2 = new AdminInventoryMedicine();
            m2.setName("Paracetamol 500mg");
            m2.setSku("ADM-MED-002");
            m2.setGroup("Analgesics");
            m2.setManufacturer("Panadol Care");
            m2.setDosageForm("Tablet");
            m2.setStrength("500mg");
            m2.setPrice(new BigDecimal("4.50"));
            m2.setContractPrice(new BigDecimal("3.00"));
            m2.setStock(500);
            m2.setUnit("Units");
            m2.setBatchId("BAT-[#PCM]-104");
            m2.setStorageLocation("Pharmacy Warehouse Shelf 2");
            m2.setExpirationDate(LocalDate.now().plusMonths(36));
            m2.setSupplier("Global Health Supply");
            m2.setRefrigerated(false);
            m2.setControlled(false);
            m2.setFlammable(false);
            m2.setHowToUse("Take 1-2 tablets every 4-6 hours as needed for fever or pain.");
            m2.setSideEffects("Drowsiness, liver impairment if overdosed.");
            adminMedRepository.save(m2);

            log.info("Default admin inventory medicines seeded successfully.");
        }
    }
}
