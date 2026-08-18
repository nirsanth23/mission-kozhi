package com.hms.Backend.pharmacist.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.pharmacist.dto.MedicineDto;
import com.hms.Backend.pharmacist.dto.MedicineStockDto;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.model.Prescription;
import com.hms.Backend.pharmacist.model.PrescriptionItem;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;
import com.hms.Backend.pharmacist.repository.PrescriptionRepository;
import java.time.format.DateTimeFormatter;
import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.repository.DisposalRecordRepository;
import com.hms.Backend.admin.repository.AdminInventoryMedicineRepository;
import com.hms.Backend.admin.repository.InventoryItemRepository;
import com.hms.Backend.admin.model.AdminInventoryMedicine;
import com.hms.Backend.admin.model.InventoryItem;
import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import com.hms.Backend.admin.model.StockMovement;
import com.hms.Backend.admin.repository.StockMovementRepository;
import org.springframework.security.core.context.SecurityContextHolder;

@Service
@Transactional
public class MedicineService {

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private MedicineStockRepository medicineStockRepository;

    @Autowired
    private DisposalRecordRepository disposalRecordRepository;

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private AdminInventoryMedicineRepository adminMedRepository;

    @Autowired
    private InventoryItemRepository adminItemRepository;

    @Autowired
    private AdminNotificationRepository adminNotificationRepository;

    @Autowired
    private StockMovementRepository stockMovementRepository;

    // Compute inventory totals server-side so every client sees identical stock and expiry calculations.
    public MedicineDto toDto(Medicine m) {
        LocalDate today = LocalDate.now();
        int totalStock = 0;
        int expiredStock = 0;

        List<MedicineStockDto> batches = new ArrayList<>();

        if (m.getStockBatches() != null) {
            for (MedicineStock batch : m.getStockBatches()) {
                if (batch.getDeleted() != null && batch.getDeleted()) {
                    continue;
                }
                Integer batchQty = batch.getQuantity();
                int qty = batchQty != null ? batchQty : 0;
                totalStock += qty;

                boolean expired = false;
                if (batch.getExpiryDate() != null && !batch.getExpiryDate().isEmpty()) {
                    try {
                        LocalDate expiry = LocalDate.parse(batch.getExpiryDate());
                        if (expiry.isBefore(today)) {
                            expiredStock += qty;
                            expired = true;
                        }
                    } catch (Exception ignored) {}
                }

                MedicineStockDto batchDto = new MedicineStockDto();
                batchDto.setId(batch.getId());
                batchDto.setVendorBatchId(batch.getVendorBatchId());
                batchDto.setQuantity(qty);
                batchDto.setManufacturingDate(batch.getManufacturingDate());
                batchDto.setExpiryDate(batch.getExpiryDate());
                batchDto.setExpired(expired);
                batches.add(batchDto);
            }
        }
        MedicineDto res = new MedicineDto();
        res.setId(m.getId());
        res.setSku(m.getSku());
        res.setName(m.getName());
        res.setGroup(m.getGroup());
        res.setManufacturer(m.getManufacturer());
        res.setDosageForm(m.getDosageForm());
        res.setStrength(m.getStrength());
        res.setPrice(m.getPrice());
        res.setContractPrice(m.getContractPrice());
        res.setManufacturingDate(
            m.getStockBatches() != null && !m.getStockBatches().isEmpty()
                ? m.getStockBatches().get(0).getManufacturingDate()
                : null
        );
        res.setLastUpdated(m.getLastUpdated());
        res.setRefrigerated(m.getRefrigerated() != null ? m.getRefrigerated() : false);
        res.setControlled(m.getControlled() != null ? m.getControlled() : false);
        res.setFlammable(m.getFlammable() != null ? m.getFlammable() : false);
        res.setHowToUse(m.getHowToUse());
        res.setSideEffects(m.getSideEffects());
        res.setStock(totalStock);
        res.setVendorBatchId(m.getStockBatches() != null && !m.getStockBatches().isEmpty() ? m.getStockBatches().get(0).getVendorBatchId() : null);
        res.setExpiryDate(m.getStockBatches() != null && !m.getStockBatches().isEmpty() ? m.getStockBatches().get(0).getExpiryDate() : null);
        res.setExpiredStock(expiredStock);
        res.setActiveStock(totalStock - expiredStock);
        res.setStockBatches(batches);
        return res;
    }

    public List<MedicineDto> getAllMedicines() {
        List<MedicineDto> result = new ArrayList<>();
        for (Medicine m : medicineRepository.findAll()) {
            if (m.getDeleted() == null || !m.getDeleted()) {
                result.add(toDto(m));
            }
        }
        return result;
    }

    public MedicineDto getMedicineById(Long id) {
        Medicine m = medicineRepository.findById(id)
                .filter(med -> med.getDeleted() == null || !med.getDeleted())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));
        return toDto(m);
    }

    // Prevent duplicate medicine records so stock history stays consolidated under a single medicine.
    public MedicineDto createMedicine(MedicineDto payload) {
        String name = payload.getName();

        if (medicineRepository.findByNameIgnoreCase(name).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Medicine with this name already exists. Please add a new stock batch instead."
            );
        }

        if (payload.getPrice() != null && payload.getContractPrice() != null
                && payload.getContractPrice().compareTo(payload.getPrice()) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Contract price cannot exceed the selling price."
            );
        }

        Medicine medicine = new Medicine();
        if (payload.getSku() != null && !payload.getSku().isBlank() && medicineRepository.findBySku(payload.getSku()).isEmpty()) {
            medicine.setSku(payload.getSku());
        } else {
            medicine.setSku(generateNextSku());
        }
        medicine.setName(name);
        medicine.setGroup(payload.getGroup());
        medicine.setManufacturer(payload.getManufacturer());
        medicine.setDosageForm(payload.getDosageForm());
        medicine.setStrength(payload.getStrength());
        medicine.setPrice(payload.getPrice());
        medicine.setContractPrice(payload.getContractPrice());
        medicine.setHowToUse(payload.getHowToUse());
        medicine.setSideEffects(payload.getSideEffects());
        medicine.setLastUpdated(payload.getLastUpdated() != null ? payload.getLastUpdated() : LocalDateTime.now());
        medicine.setRefrigerated(payload.getRefrigerated() != null ? payload.getRefrigerated() : false);
        medicine.setControlled(payload.getControlled() != null ? payload.getControlled() : false);
        medicine.setFlammable(payload.getFlammable() != null ? payload.getFlammable() : false);
        Medicine saved = medicineRepository.save(medicine);

        MedicineStock batch = new MedicineStock();
        batch.setQuantity(payload.getStock() != null ? payload.getStock() : 0);
        batch.setManufacturingDate((String) payload.getManufacturingDate());
        batch.setExpiryDate(payload.getExpiryDate());
        batch.setMedicine(saved);
        MedicineStock savedBatch = medicineStockRepository.save(batch);
        String sku = saved.getSku() != null ? saved.getSku() : ("SKU-" + saved.getId());
        savedBatch.setVendorBatchId(sku + "-B1");
        savedBatch = medicineStockRepository.save(savedBatch);
        medicineStockRepository.flush();

        if (saved.getStockBatches() == null) {
            saved.setStockBatches(new ArrayList<>());
        }
        saved.getStockBatches().add(savedBatch);

        // Auto-sync new medicine into Admin Inventory catalog with 0 stock (marked out of stock in admin)
        try {
            if (adminMedRepository.findBySku(saved.getSku()).isEmpty()) {
                AdminInventoryMedicine adminMed = new AdminInventoryMedicine();
                adminMed.setName(saved.getName());
                adminMed.setSku(saved.getSku());
                adminMed.setGroup(saved.getGroup());
                adminMed.setManufacturer(saved.getManufacturer());
                adminMed.setDosageForm(saved.getDosageForm());
                adminMed.setStrength(saved.getStrength());
                adminMed.setPrice(saved.getPrice());
                adminMed.setContractPrice(saved.getContractPrice());
                adminMed.setStock(0); // Marked out of stock in admin inventory
                adminMed.setUnit("Units");
                adminMed.setBatchId(saved.getSku() + "-B1");
                adminMed.setStorageLocation("Pharmacy Warehouse");
                if (payload.getExpiryDate() != null && !payload.getExpiryDate().isBlank()) {
                    try {
                        adminMed.setExpirationDate(LocalDate.parse(payload.getExpiryDate()));
                    } catch (Exception ignored) {}
                }
                adminMed.setSupplier(saved.getManufacturer());
                adminMed.setRefrigerated(saved.getRefrigerated());
                adminMed.setControlled(saved.getControlled());
                adminMed.setFlammable(saved.getFlammable());
                adminMed.setHowToUse(saved.getHowToUse());
                adminMed.setSideEffects(saved.getSideEffects());
                adminMed.setDeleted(false);
                adminMedRepository.save(adminMed);
            }

            // Create notification alert for Admin
            AdminNotification notif = new AdminNotification();
            notif.setTitle("New Medicine Registered in Pharmacy");
            notif.setMessage("Pharmacist added new medicine '" + saved.getName() + "' (" + saved.getSku() + "). Added to Admin Inventory catalog with 0 stock (Out of Stock).");
            notif.setType("WARNING");
            notif.setRead(false);
            notif.setCreatedAt(LocalDateTime.now());
            adminNotificationRepository.save(notif);
            // Record stock movement in ledger as OUT with sourceTarget "Pharmacy Catalog"
            StockMovement movement = new StockMovement();
            movement.setDateTime(LocalDateTime.now());
            movement.setItem(saved.getName());
            movement.setCategory(saved.getGroup() != null && !saved.getGroup().isBlank() ? saved.getGroup() : "Medicines");
            movement.setBatchNo(savedBatch.getVendorBatchId() != null ? savedBatch.getVendorBatchId() : (saved.getSku() + "-B1"));
            movement.setType("OUT");
            movement.setQty(-Math.abs(payload.getStock() != null ? payload.getStock() : 0));
            movement.setSourceTarget("Pharmacy Catalog");
            movement.setUser("Pharmacist");
            stockMovementRepository.save(movement);
        } catch (Exception e) {
            System.err.println("Failed to sync new medicine to admin inventory or send notification: " + e.getMessage());
        }

        return toDto(saved);
    }

    // Add stock as independent batches to preserve expiry/manufacturing traceability per lot.
    public MedicineDto addStock(Long medicineId, Map<String, Object> payload) {
        Medicine medicine = medicineRepository.findById(medicineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));

        MedicineStock batch = new MedicineStock();
        batch.setQuantity(payload.get("quantity") != null ? ((Number) payload.get("quantity")).intValue() : 0);
        batch.setManufacturingDate((String) payload.get("manufacturingDate"));
        batch.setExpiryDate((String) payload.get("expiryDate"));
        batch.setMedicine(medicine);
        MedicineStock savedBatch = medicineStockRepository.save(batch);
        int existingCount = 0;
        if (medicine.getStockBatches() != null) {
            for (MedicineStock ms : medicine.getStockBatches()) {
                if (ms.getId() != null && !ms.getId().equals(savedBatch.getId())) {
                    existingCount++;
                }
            }
        }
        int nextBatchNumber = existingCount + 1;
        String sku = medicine.getSku() != null ? medicine.getSku() : ("SKU-" + medicine.getId());
        savedBatch.setVendorBatchId(sku + "-B" + nextBatchNumber);
        medicineStockRepository.save(savedBatch);

        Object lastUpdatedVal = payload.get("lastUpdated");
        if (lastUpdatedVal instanceof String && !((String) lastUpdatedVal).isEmpty()) {
            try {
                medicine.setLastUpdated(LocalDateTime.parse((String) lastUpdatedVal));
            } catch (Exception e) {
                medicine.setLastUpdated(LocalDateTime.now());
            }
        } else {
            medicine.setLastUpdated(LocalDateTime.now());
        }
        medicineRepository.save(medicine);

        return toDto(medicineRepository.findById(medicineId).get());
    }

    public MedicineDto updateStock(Long medicineId, Long stockId, Map<String, Object> payload) {
        Medicine medicine = medicineRepository.findById(medicineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));

        MedicineStock batch = medicineStockRepository.findById(stockId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock batch not found"));

        if (!batch.getMedicine().getId().equals(medicineId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stock batch does not belong to this medicine");
        }

        if (payload.containsKey("quantity") && payload.get("quantity") != null) {
            batch.setQuantity(((Number) payload.get("quantity")).intValue());
        }
        if (payload.containsKey("manufacturingDate")) {
            batch.setManufacturingDate((String) payload.get("manufacturingDate"));
        }
        if (payload.containsKey("expiryDate")) {
            batch.setExpiryDate((String) payload.get("expiryDate"));
        }
        if (payload.containsKey("vendorBatchId") && payload.get("vendorBatchId") != null && !String.valueOf(payload.get("vendorBatchId")).trim().isEmpty()) {
            batch.setVendorBatchId(String.valueOf(payload.get("vendorBatchId")).trim());
        }

        medicineStockRepository.save(batch);

        if (payload.containsKey("lastUpdated") && payload.get("lastUpdated") != null) {
            String luVal = (String) payload.get("lastUpdated");
            if (!luVal.isEmpty()) {
                try {
                    medicine.setLastUpdated(LocalDateTime.parse(luVal));
                } catch (Exception e) {
                    medicine.setLastUpdated(LocalDateTime.now());
                }
            } else {
                medicine.setLastUpdated(LocalDateTime.now());
            }
            medicineRepository.save(medicine);
        }

        return toDto(medicineRepository.findById(medicineId).get());
    }

    public MedicineDto deleteStock(Long medicineId, Long stockId, String reason) {
        // Check parent first to return a clear 404 when the medicine itself was removed.
        Medicine medicine = medicineRepository.findById(medicineId)
                .filter(m -> m.getDeleted() == null || !m.getDeleted())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));

        // Enforce parent-child ownership to prevent deleting a batch from another medicine by id.
        MedicineStock batch = medicineStockRepository.findById(stockId)
                .filter(b -> b.getDeleted() == null || !b.getDeleted())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock batch not found"));

        if (!batch.getMedicine().getId().equals(medicineId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stock batch does not belong to this medicine");
        }

        batch.setDeleted(true);
        medicineStockRepository.save(batch);

        DisposalRecord record = new DisposalRecord();
        record.setRecordType("STOCK_BATCH");
        record.setOriginalId(batch.getId());
        record.setReferenceCode(batch.getVendorBatchId());
        record.setItemName(medicine.getName() + " (Batch " + batch.getVendorBatchId() + ")");
        record.setReason(reason != null && !reason.trim().isEmpty() ? reason : "Deleted");
        record.setDetails("Medicine ID: " + medicineId + ", Vendor Batch ID: " + batch.getVendorBatchId() + ", Quantity: " + batch.getQuantity() + ", Expiry: " + batch.getExpiryDate());
        record.setDisposedAt(LocalDateTime.now());
        record.setDisposedBy(getCurrentUsername());
        disposalRecordRepository.save(record);

        return toDto(medicine);
    }

    public MedicineDto updateMedicine(Long id, MedicineDto payload) {
        Medicine existing = medicineRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));

        BigDecimal targetPrice = payload.getPrice() != null ? payload.getPrice() : existing.getPrice();
        BigDecimal targetContractPrice = payload.getContractPrice() != null ? payload.getContractPrice() : existing.getContractPrice();
        if (targetPrice != null && targetContractPrice != null && targetContractPrice.compareTo(targetPrice) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Contract price cannot exceed the selling price."
            );
        }

        existing.setSku((payload.getSku() == null || payload.getSku().trim().isEmpty()) ? existing.getSku() : payload.getSku().trim());
        existing.setName(payload.getName());
        existing.setGroup(payload.getGroup());
        existing.setManufacturer(payload.getManufacturer());
        existing.setDosageForm(payload.getDosageForm());
        existing.setStrength(payload.getStrength());
        existing.setPrice(payload.getPrice());
        existing.setContractPrice(
            payload.getContractPrice() == null
                ? existing.getContractPrice()
                : payload.getContractPrice()
        );
        existing.setHowToUse(payload.getHowToUse());
        existing.setSideEffects(payload.getSideEffects());
        existing.setLastUpdated(payload.getLastUpdated() != null ? payload.getLastUpdated() : LocalDateTime.now());
        existing.setRefrigerated(payload.getRefrigerated() != null ? payload.getRefrigerated() : false);
        existing.setControlled(payload.getControlled() != null ? payload.getControlled() : false);
        existing.setFlammable(payload.getFlammable() != null ? payload.getFlammable() : false);

        return toDto(medicineRepository.save(existing));
    }

    public void deleteMedicine(Long id, String reason) {
        Medicine m = medicineRepository.findById(id)
                .filter(med -> med.getDeleted() == null || !med.getDeleted())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found"));
        m.setDeleted(true);
        medicineRepository.save(m);

        DisposalRecord record = new DisposalRecord();
        record.setRecordType("MEDICINE");
        record.setOriginalId(m.getId());
        record.setReferenceCode(m.getSku());
        record.setItemName(m.getName());
        record.setReason(reason != null && !reason.trim().isEmpty() ? reason : "Deleted");
        record.setDetails("Group: " + m.getGroup() + ", Manufacturer: " + m.getManufacturer() + ", DosageForm: " + m.getDosageForm() + ", Strength: " + m.getStrength() + ", Price: " + m.getPrice());
        record.setDisposedAt(LocalDateTime.now());
        record.setDisposedBy(getCurrentUsername());
        disposalRecordRepository.save(record);
    }

    private String getCurrentUsername() {
        try {
            var auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null) {
                return auth.getName();
            }
        } catch (Exception e) {
            // Ignored
        }
        return "System";
    }

    private String generateNextSku() {
        List<Medicine> allPharmacy = medicineRepository.findAll();
        List<AdminInventoryMedicine> allAdminMeds = adminMedRepository.findAll();
        List<InventoryItem> allAdminItems = adminItemRepository.findAll();

        long maxNum = 0;

        for (Medicine m : allPharmacy) {
            if (m.getSku() != null) {
                String s = m.getSku();
                int idx = s.lastIndexOf('-');
                if (idx != -1) {
                    try {
                        long n = Long.parseLong(s.substring(idx + 1));
                        if (n > maxNum) maxNum = n;
                    } catch (Exception e) {}
                }
            }
        }

        for (AdminInventoryMedicine m : allAdminMeds) {
            if (m.getSku() != null) {
                String s = m.getSku();
                int idx = s.lastIndexOf('-');
                if (idx != -1) {
                    try {
                        long n = Long.parseLong(s.substring(idx + 1));
                        if (n > maxNum) maxNum = n;
                    } catch (Exception e) {}
                }
            }
        }

        for (InventoryItem i : allAdminItems) {
            if (i.getSku() != null) {
                String s = i.getSku();
                int idx = s.lastIndexOf('-');
                if (idx != -1) {
                    try {
                        long n = Long.parseLong(s.substring(idx + 1));
                        if (n > maxNum) maxNum = n;
                    } catch (Exception e) {}
                }
            }
        }

        long nextNumber = maxNum + 1;
        String sku = "SKU-MED-" + nextNumber;

        while (medicineRepository.findBySku(sku).isPresent() || adminMedRepository.findBySku(sku).isPresent()) {
            nextNumber++;
            sku = "SKU-MED-" + nextNumber;
        }

        return sku;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMedicineUsage(Long id, String timeframe) {
        if (id == null) {
            return Collections.emptyList();
        }
        Medicine med = medicineRepository.findById(id).orElse(null);
        if (med == null) {
            return Collections.emptyList();
        }

        String name = med.getName();
        String sku = med.getSku();
        String codeVal = String.valueOf(med.getId());

        List<Prescription> prescriptions = prescriptionRepository.findByMedicineNameOrCode(name, sku);

        List<Map<String, Object>> result = new ArrayList<>();
        LocalDate today = LocalDate.now();
        DateTimeFormatter labelFormatter = DateTimeFormatter.ofPattern("MMM d");
        DateTimeFormatter dateFormatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");

        boolean isWeekly = "WEEKLY".equalsIgnoreCase(timeframe);

        if (isWeekly) {
            // Generate last 12 weeks
            for (int i = 11; i >= 0; i--) {
                LocalDate startOfWeek = today.minusWeeks(i).with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
                LocalDate endOfWeek = startOfWeek.plusDays(6);

                Map<String, Object> entry = new java.util.HashMap<>();
                entry.put("startDate", startOfWeek.format(dateFormatter));
                entry.put("endDate", endOfWeek.format(dateFormatter));
                entry.put("label", startOfWeek.format(labelFormatter) + " - " + endOfWeek.format(labelFormatter));
                entry.put("count", 0);
                entry.put("quantity", 0.0);
                result.add(entry);
            }

            for (Prescription p : prescriptions) {
                if (p.getSentToPharmacyAt() == null) continue;
                LocalDate pDate = p.getSentToPharmacyAt().toLocalDate();

                double qtyForPrescription = 0.0;
                boolean matches = false;

                for (PrescriptionItem item : p.getItems()) {
                    if (isItemMatching(item, name, sku, codeVal)) {
                        matches = true;
                        qtyForPrescription += parseItemQuantity(item.getQuantity());
                    }
                }

                if (matches) {
                    for (Map<String, Object> entry : result) {
                        LocalDate sW = LocalDate.parse((String) entry.get("startDate"));
                        LocalDate eW = LocalDate.parse((String) entry.get("endDate"));
                        if (!pDate.isBefore(sW) && !pDate.isAfter(eW)) {
                            entry.put("count", (int) entry.get("count") + 1);
                            entry.put("quantity", (double) entry.get("quantity") + qtyForPrescription);
                            break;
                        }
                    }
                }
            }
        } else {
            // Generate last 30 days
            for (int i = 29; i >= 0; i--) {
                LocalDate d = today.minusDays(i);

                Map<String, Object> entry = new java.util.HashMap<>();
                entry.put("date", d.format(dateFormatter));
                entry.put("label", d.format(labelFormatter));
                entry.put("count", 0);
                entry.put("quantity", 0.0);
                result.add(entry);
            }

            for (Prescription p : prescriptions) {
                if (p.getSentToPharmacyAt() == null) continue;
                LocalDate pDate = p.getSentToPharmacyAt().toLocalDate();

                double qtyForPrescription = 0.0;
                boolean matches = false;

                for (PrescriptionItem item : p.getItems()) {
                    if (isItemMatching(item, name, sku, codeVal)) {
                        matches = true;
                        qtyForPrescription += parseItemQuantity(item.getQuantity());
                    }
                }

                if (matches) {
                    String formattedPDate = pDate.format(dateFormatter);
                    for (Map<String, Object> entry : result) {
                        if (entry.get("date").equals(formattedPDate)) {
                            entry.put("count", (int) entry.get("count") + 1);
                            entry.put("quantity", (double) entry.get("quantity") + qtyForPrescription);
                            break;
                        }
                    }
                }
            }
        }

        return result;
    }

    private boolean isItemMatching(PrescriptionItem item, String name, String sku, String codeVal) {
        if (item.getMedicineName() != null && item.getMedicineName().trim().equalsIgnoreCase(name.trim())) {
            return true;
        }
        if (item.getMedicineCode() != null) {
            String code = item.getMedicineCode().trim();
            if (code.equalsIgnoreCase(sku) || code.equalsIgnoreCase(codeVal)) {
                return true;
            }
        }
        return false;
    }

    private double parseItemQuantity(String value) {
        if (value == null || value.trim().isEmpty()) {
            return 0.0;
        }
        try {
            java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("[0-9]+(?:\\.[0-9]+)?").matcher(value);
            if (matcher.find()) {
                return Double.parseDouble(matcher.group());
            }
        } catch (Exception e) {
            // Ignore
        }
        return 0.0;
    }
}
