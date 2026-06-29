package com.hms.Backend.config;

import java.time.LocalDateTime;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.repository.DisposalRecordRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@RequiredArgsConstructor
@Slf4j
public class DisposalRecordSeeder implements CommandLineRunner {

    private final DisposalRecordRepository disposalRecordRepository;

    @Override
    public void run(String... args) {
        if (disposalRecordRepository.count() == 0) {
            log.info("Seeding initial disposal & dispatch records to database...");

            createRecord("MEDICINE", 101L, "SKU-9942", "Amoxicillin 500mg (Expired)", "Expired Stock",
                         "Group: Antibiotics, Manufacturer: Pfizer, DosageForm: Capsule, Price: $12.50",
                         LocalDateTime.now().minusDays(2), "Dr. Sarath Perera");

            createRecord("STOCK_BATCH", 204L, "SKU-102-B2", "Paracetamol 500mg (Batch SKU-102-B2)", "Dispatched to Ward",
                         "Medicine ID: 102, Vendor Batch ID: SKU-102-B2, Quantity: 200, Expiry: 2026-12-31",
                         LocalDateTime.now().minusDays(5), "Chief Pharmacist");

            createRecord("ASSET", 305L, "ASSET-2022-4412", "Defibrillator Unit B-4", "Decommissioned / Damaged",
                         "SerialNumber: DFB-8890, Category: Clinical Equipment, Value: 8500.00, Location: Emergency Room",
                         LocalDateTime.now().minusDays(10), "Admin User");

            createRecord("PRESCRIPTION", 402L, "RX-884920", "Prescription #884920 (Patient: Supun Perera)", "Cancelled / Expired",
                         "Prescription ID: 402, Doctor: Dr. Nimal Jayasinghe, Patient: Supun Perera, Items: 3",
                         LocalDateTime.now().minusDays(12), "System Auto-Clean");

            createRecord("STOCK_BATCH", 209L, "SKU-405-B1", "Ibuprofen 400mg (Batch SKU-405-B1)", "Damaged Package Recall",
                         "Medicine ID: 405, Vendor Batch ID: SKU-405-B1, Quantity: 50, Expiry: 2025-08-15",
                         LocalDateTime.now().minusDays(15), "Inventory Manager");

            log.info("Successfully seeded 5 disposal & dispatch records.");
        } else {
            log.info("Disposal records table not empty, skipping seeding.");
        }
    }

    private void createRecord(String recordType, Long originalId, String referenceCode, String itemName,
                              String reason, String details, LocalDateTime disposedAt, String disposedBy) {
        DisposalRecord record = new DisposalRecord();
        record.setRecordType(recordType);
        record.setOriginalId(originalId);
        record.setReferenceCode(referenceCode);
        record.setItemName(itemName);
        record.setReason(reason);
        record.setDetails(details);
        record.setDisposedAt(disposedAt);
        record.setDisposedBy(disposedBy);

        disposalRecordRepository.save(record);
    }
}
