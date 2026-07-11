package com.hms.Backend.config;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import com.hms.Backend.admin.model.Asset;
import com.hms.Backend.admin.repository.AssetRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@RequiredArgsConstructor
@Slf4j
public class AdminAssetSeeder implements CommandLineRunner {

    private final AssetRepository assetRepository;

    @Override
    public void run(String... args) {
        if (assetRepository.count() == 0) {
            log.info("Seeding initial assets to database...");

            createAsset("AST-EQU-1", "MRI Scanner G-500", "CRITICAL CARE", "critical", 
                        "SN: 4421156699", "Clinical Equipment", "2023-10-12", "1250000.00", 
                        "Radiology Dept.", "Floor 1, North Wing");

            createAsset("AST-FUR-1", "Ergonomic Task Chairs (Set of 10)", "STANDARD", "standard", 
                        "LOT: FUR-77-2024", "Furniture", "2024-01-05", "4500.00", 
                        "HR Admin Office", "Floor 4, East Wing");

            createAsset("AST-EQU-2", "Patient Vital Monitor X-Series", "MAINTENANCE DUE", "warning", 
                        "SN: VTL-900801", "Clinical Equipment", "2022-03-22", "18200.00", 
                        "ICU Unit 4", "Floor 2, South Wing");

            createAsset("AST-FAC-1", "Medical Grade Refrigerator", "CLINICAL STORAGE", "info", 
                        "SN: RF-55221-R", "Facility Asset", "2023-12-15", "12400.00", 
                        "Pharmacy Storage", "Basement Level 1");

            log.info("Successfully seeded 4 assets.");
        } else {
            log.info("Assets table not empty, skipping seeding.");
        }
    }

    private void createAsset(String assetId, String name, String badge, String badgeType, 
                             String serialNumber, String category, String dateStr, String valueStr, 
                             String location, String subLocation) {
        Asset asset = new Asset();
        asset.setAssetId(assetId);
        asset.setName(name);
        asset.setBadge(badge);
        asset.setBadgeType(badgeType);
        asset.setSerialNumber(serialNumber);
        asset.setCategory(category);
        asset.setPurchaseDate(LocalDate.parse(dateStr));
        BigDecimal value = new BigDecimal(valueStr);
        asset.setPurchaseValue(value);
        asset.setCurrentValue(value);
        asset.setLocation(location);
        asset.setSubLocation(subLocation);

        assetRepository.save(asset);
    }
}
