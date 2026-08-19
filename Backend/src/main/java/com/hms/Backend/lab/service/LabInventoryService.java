package com.hms.Backend.lab.service;

import com.hms.Backend.admin.model.LabTechnician;
import com.hms.Backend.admin.repository.LabTechnicianRepository;
import com.hms.Backend.lab.dto.*;
import com.hms.Backend.lab.model.*;
import com.hms.Backend.lab.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class LabInventoryService {

    private final LabInventoryItemRepository labInventoryItemRepository;
    private final LabInventoryTransactionRepository labInventoryTransactionRepository;
    private final LabTestReagentConfigRepository labTestReagentConfigRepository;
    private final LabInventoryAlertRepository labInventoryAlertRepository;
    private final LabTechnicianRepository labTechnicianRepository;

    private static final String STATUS_SUFFICIENT = "SUFFICIENT";
    private static final String STATUS_LOW = "LOW";
    private static final String STATUS_CRITICAL = "CRITICAL";
    private static final String STATUS_EXPIRED = "EXPIRED";

    private String getCurrentUsername() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    private LabTechnician getCurrentlyLoggedInTechnician() {
        String username = getCurrentUsername();
        return labTechnicianRepository.findByLabTechId(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Technician profile not found"));
    }

    @Transactional(readOnly = true)
    public List<LabInventoryItemDto> getItemsByLab(String labCategory) {
        List<LabInventoryItem> items = labInventoryItemRepository.findByLabCategory(labCategory);
        return items.stream().map(item -> {
            updateItemStatus(item);
            return mapToItemDto(item);
        }).collect(Collectors.toList());
    }

    @Transactional
    public LabInventoryItemDto addInventoryItem(AddInventoryItemRequest request) {
        if (request.getItemName() == null || request.getItemName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Item name is required");
        }

        String itemCode = generateItemCode(request.getLabCategory());

        LabInventoryItem item = LabInventoryItem.builder()
                .itemName(request.getItemName())
                .itemCode(itemCode)
                .labCategory(request.getLabCategory())
                .unit(request.getUnit())
                .currentQuantity(request.getInitialQuantity() != null ? request.getInitialQuantity() : BigDecimal.ZERO)
                .minimumThreshold(request.getMinimumThreshold())
                .reorderQuantity(request.getReorderQuantity())
                .expiryDate(request.getExpiryDate())
                .supplierName(request.getSupplierName())
                .batchNumber(request.getBatchNumber())
                .unitCost(request.getUnitCost())
                .notes(request.getNotes())
                .createdBy(getCurrentUsername())
                .build();

        updateItemStatus(item);
        LabInventoryItem savedItem = labInventoryItemRepository.save(item);

        if (request.getInitialQuantity() != null && request.getInitialQuantity().compareTo(BigDecimal.ZERO) > 0) {
            recordTransaction(savedItem, "INITIAL_STOCK", request.getInitialQuantity(), BigDecimal.ZERO,
                    request.getInitialQuantity(), null, null, "Initial stock entry", request.getBatchNumber());
        }

        checkAndCreateAlerts(savedItem);
        return mapToItemDto(savedItem);
    }

    @Transactional
    public LabInventoryItemDto addStock(Long itemId, AddStockRequest request) {
        LabInventoryItem item = labInventoryItemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item not found"));

        BigDecimal before = item.getCurrentQuantity();
        BigDecimal change = request.getQuantity();
        item.setCurrentQuantity(before.add(change));

        if (request.getBatchNumber() != null)
            item.setBatchNumber(request.getBatchNumber());

        updateItemStatus(item);
        LabInventoryItem savedItem = labInventoryItemRepository.save(item);

        recordTransaction(savedItem, "STOCK_IN", change, before, savedItem.getCurrentQuantity(), null, null,
                request.getNotes(), request.getBatchNumber());

        // Auto acknowledge alerts
        if (savedItem.getCurrentQuantity().compareTo(savedItem.getMinimumThreshold()) > 0) {
            labInventoryAlertRepository.findByItemIdAndAlertTypeAndIsAcknowledgedFalse(itemId, "LOW_STOCK")
                    .ifPresent(alert -> acknowledgeAlertInternal(alert));
            labInventoryAlertRepository.findByItemIdAndAlertTypeAndIsAcknowledgedFalse(itemId, "CRITICAL_STOCK")
                    .ifPresent(alert -> acknowledgeAlertInternal(alert));
        }

        return mapToItemDto(savedItem);
    }

    @Transactional
    public LabInventoryItemDto logWastage(Long itemId, WastageRequest request) {
        LabInventoryItem item = labInventoryItemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item not found"));

        if (request.getQuantity().compareTo(item.getCurrentQuantity()) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient stock to log wastage");
        }

        BigDecimal before = item.getCurrentQuantity();
        BigDecimal change = request.getQuantity().negate();
        item.setCurrentQuantity(before.add(change));

        updateItemStatus(item);
        LabInventoryItem savedItem = labInventoryItemRepository.save(item);

        recordTransaction(savedItem, "WASTAGE", change, before, savedItem.getCurrentQuantity(), null, null,
                request.getReason(), request.getBatchNumber());
        checkAndCreateAlerts(savedItem);

        return mapToItemDto(savedItem);
    }

    @Transactional
    public LabInventoryItemDto adjustStock(Long itemId, AdjustmentRequest request) {
        LabInventoryItem item = labInventoryItemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item not found"));

        BigDecimal before = item.getCurrentQuantity();
        BigDecimal newValue = request.getNewQuantity();
        BigDecimal change = newValue.subtract(before);

        item.setCurrentQuantity(newValue);
        updateItemStatus(item);
        LabInventoryItem savedItem = labInventoryItemRepository.save(item);

        recordTransaction(savedItem, "MANUAL_ADJUSTMENT", change, before, newValue, null, null, request.getReason(),
                item.getBatchNumber());
        checkAndCreateAlerts(savedItem);

        return mapToItemDto(savedItem);
    }
    //Auto Deduction of inventory for completed test
    @Transactional
    public void autoDeductForCompletedTest(String testCode, Long requestItemId, String technicianUsername) {
        try {
            List<LabTestReagentConfig> configs = labTestReagentConfigRepository.findByTestCodeAndIsActiveTrue(testCode);
            for (LabTestReagentConfig config : configs) {
                Optional<LabInventoryItem> itemOpt = labInventoryItemRepository.findById(config.getItemId());
                if (itemOpt.isEmpty()) {
                    log.warn("Auto-deduction: Item {} not found for config {}", config.getItemId(), config.getId());
                    continue;
                }

                LabInventoryItem item = itemOpt.get();
                if ("INACTIVE".equals(item.getStatus())) {
                    log.warn("Auto-deduction: Item {} is INACTIVE", item.getId());
                    continue;
                }

                BigDecimal before = item.getCurrentQuantity();
                BigDecimal needed = config.getQuantityPerTest();
                BigDecimal toDeduct = needed;

                if (before.compareTo(needed) < 0) {
                    log.warn(
                            "Auto-deduction: Insufficient stock for item {}. Needed {}, available {}. Deducting all available.",
                            item.getId(), needed, before);
                    toDeduct = before;
                }

                if (toDeduct.compareTo(BigDecimal.ZERO) > 0) {
                    boolean alreadyDeducted = labInventoryTransactionRepository.existsByItemIdAndRequestItemIdAndTransactionType(item.getId(), requestItemId, "AUTO_DEDUCTION");
                    if (alreadyDeducted) {
                        log.info("Auto-deduction: Already deducted for item {} and request {}", item.getId(), requestItemId);
                        continue;
                    }

                    item.setCurrentQuantity(before.subtract(toDeduct));
                    updateItemStatus(item);
                    labInventoryItemRepository.save(item);

                    recordTransaction(item, "AUTO_DEDUCTION", toDeduct.negate(), before, item.getCurrentQuantity(),
                            testCode, requestItemId, "Auto-deduction for test " + testCode, item.getBatchNumber());
                    checkAndCreateAlerts(item);
                }
            }
        } catch (Exception e) {
            log.error("CRITICAL: Inventory auto-deduction failed for request item {}: {}", requestItemId,
                    e.getMessage());
        }
    }

    @Transactional
    public void checkAndCreateAlerts(LabInventoryItem item) {
        BigDecimal qty = item.getCurrentQuantity();
        BigDecimal min = item.getMinimumThreshold();
        LocalDate expiry = item.getExpiryDate();
        LocalDate today = LocalDate.now();

        // Critical stock check
        if (qty.compareTo(BigDecimal.ZERO) <= 0) {
            createAlertIfNotExists(item, "CRITICAL_STOCK", "Stock is depleted (0 quantity remaining).");
        }
        // Low stock check
        else if (qty.compareTo(min) <= 0) {
            createAlertIfNotExists(item, "LOW_STOCK",
                    "Stock level is low (" + qty + " remaining, threshold is " + min + ").");
        }

        if (expiry != null) {
            // Expired check
            if (expiry.isBefore(today)) {
                createAlertIfNotExists(item, "EXPIRED", "Item has expired on " + expiry + ".");
            }
            // Expiring soon check
            else if (ChronoUnit.DAYS.between(today, expiry) <= 30) {
                createAlertIfNotExists(item, "EXPIRING_SOON", "Item is expiring soon on " + expiry + " ("
                        + ChronoUnit.DAYS.between(today, expiry) + " days remaining).");
            }
        }
    }

    private void createAlertIfNotExists(LabInventoryItem item, String type, String message) {
        Optional<LabInventoryAlert> existing = labInventoryAlertRepository
                .findByItemIdAndAlertTypeAndIsAcknowledgedFalse(item.getId(), type);
        if (existing.isEmpty()) {
            LabInventoryAlert alert = LabInventoryAlert.builder()
                    .itemId(item.getId())
                    .itemName(item.getItemName())
                    .labCategory(item.getLabCategory())
                    .alertType(type)
                    .alertMessage(message)
                    .currentQuantity(item.getCurrentQuantity())
                    .expiryDate(item.getExpiryDate())
                    .build();
            labInventoryAlertRepository.save(alert);
        }
    }

    @Transactional(readOnly = true)
    public List<LabInventoryAlertDto> getActiveAlerts(String labCategory) {
        List<LabInventoryAlert> alerts = labInventoryAlertRepository
                .findByLabCategoryAndIsAcknowledgedFalse(labCategory);

        // Sort priority
        Map<String, Integer> priority = Map.of(
                "CRITICAL_STOCK", 1,
                "EXPIRED", 2,
                "LOW_STOCK", 3,
                "EXPIRING_SOON", 4);

        return alerts.stream()
                .sorted(Comparator.comparingInt(a -> priority.getOrDefault(a.getAlertType(), 99)))
                .map(this::mapToAlertDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public void acknowledgeAlert(Long alertId) {
        LabInventoryAlert alert = labInventoryAlertRepository.findById(alertId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Alert not found"));
        acknowledgeAlertInternal(alert);
    }

    private void acknowledgeAlertInternal(LabInventoryAlert alert) {
        alert.setAcknowledged(true);
        alert.setAcknowledgedBy(getCurrentUsername());
        alert.setAcknowledgedAt(LocalDateTime.now());
        labInventoryAlertRepository.save(alert);
    }

    @Transactional(readOnly = true)
    public List<LabTestReagentConfig> getReagentConfigs(String labCategory) {
        return labTestReagentConfigRepository.findByLabCategoryAndIsActiveTrue(labCategory);
    }

    @Transactional
    public LabTestReagentConfig addReagentConfig(AddReagentConfigRequest request) {
        LabInventoryItem item = labInventoryItemRepository.findById(request.getItemId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inventory item not found"));

        if (labTestReagentConfigRepository.existsByTestCodeAndItemId(request.getTestCode(), request.getItemId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Config already exists for this test and item");
        }

        LabTestReagentConfig config = LabTestReagentConfig.builder()
                .testCode(request.getTestCode())
                .testName(request.getTestName())
                .labCategory(item.getLabCategory())
                .itemId(request.getItemId())
                .itemName(item.getItemName())
                .quantityPerTest(request.getQuantityPerTest())
                .unit(item.getUnit())
                .build();

        return labTestReagentConfigRepository.save(config);
    }


    @Transactional(readOnly = true)
    public ConsumptionReportDto getConsumptionReport(String labCategory, LocalDate fromDate, LocalDate toDate) {
        log.info("Generating consumption report for category: '{}' from {} to {}", labCategory, fromDate, toDate);
        LocalDateTime from = fromDate.atStartOfDay();
        LocalDateTime to = toDate.atTime(23, 59, 59);

        // Normalize category
        String normalizedCat = getLabAbbreviation(labCategory);
        log.info("Normalized search category: {}", normalizedCat);

        List<LabInventoryItem> allDbItems = labInventoryItemRepository.findAll();
        log.info("Total items in database: {}", allDbItems.size());

        List<LabInventoryItem> filteredItems = allDbItems.stream()
                .filter(i -> {
                    String itemCatAbbr = getLabAbbreviation(i.getLabCategory());
                    boolean match = itemCatAbbr.equals(normalizedCat);
                    if (!match) {
                        log.debug("Skipping item '{}' with category '{}' (abbr: {})", i.getItemName(),
                                i.getLabCategory(), itemCatAbbr);
                    }
                    return match;
                })
                .collect(Collectors.toList());

        log.info("Items matching category '{}': {}", labCategory, filteredItems.size());

        StringBuilder debug = new StringBuilder();
        debug.append(String.format("Search: %s (Abbr: %s). Found %d items out of %d total DB records.",
                labCategory, normalizedCat, filteredItems.size(), allDbItems.size()));

        List<ConsumptionReportDto.ItemConsumptionDto> itemDtos = new ArrayList<>();

        for (LabInventoryItem item : filteredItems) {
            // Get transactions
            List<LabInventoryTransaction> allItemTxs = labInventoryTransactionRepository
                    .findByItemIdOrderByPerformedAtDesc(item.getId());

            // After period tx
            BigDecimal changesAfterPeriod = allItemTxs.stream()
                    .filter(tx -> tx.getPerformedAt().isAfter(to))
                    .map(LabInventoryTransaction::getQuantityChanged)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            // Period tx
            List<LabInventoryTransaction> periodTxs = allItemTxs.stream()
                    .filter(tx -> !tx.getPerformedAt().isBefore(from) && !tx.getPerformedAt().isAfter(to))
                    .collect(Collectors.toList());

            BigDecimal added = periodTxs.stream()
                    .filter(tx -> List.of("STOCK_IN", "INITIAL_STOCK", "MANUAL_ADJUSTMENT").contains(
                            tx.getTransactionType()) && tx.getQuantityChanged().compareTo(BigDecimal.ZERO) > 0)
                    .map(LabInventoryTransaction::getQuantityChanged)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal consumed = periodTxs.stream()
                    .filter(tx -> "AUTO_DEDUCTION".equals(tx.getTransactionType()))
                    .map(tx -> tx.getQuantityChanged().abs())
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal wastage = periodTxs.stream()
                    .filter(tx -> "WASTAGE".equals(tx.getTransactionType()))
                    .map(tx -> tx.getQuantityChanged().abs())
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            // Manual subtractions
            BigDecimal manualAdjOut = periodTxs.stream()
                    .filter(tx -> "MANUAL_ADJUSTMENT".equals(tx.getTransactionType())
                            && tx.getQuantityChanged().compareTo(BigDecimal.ZERO) < 0)
                    .map(tx -> tx.getQuantityChanged().abs())
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            consumed = consumed.add(manualAdjOut);

            BigDecimal closing = item.getCurrentQuantity().subtract(changesAfterPeriod);
            BigDecimal changesInPeriod = periodTxs.stream()
                    .map(LabInventoryTransaction::getQuantityChanged)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal opening = closing.subtract(changesInPeriod);

            // Add item dto
            itemDtos.add(ConsumptionReportDto.ItemConsumptionDto.builder()
                    .itemName(item.getItemName())
                    .unit(item.getUnit())
                    .openingQuantity(opening)
                    .addedQuantity(added)
                    .consumedQuantity(consumed)
                    .wastageQuantity(wastage)
                    .closingQuantity(closing)
                    .totalQuantityUsed(consumed)
                    .build());
        }

        return ConsumptionReportDto.builder()
                .labCategory(labCategory)
                .fromDate(fromDate)
                .toDate(toDate)
                .totalDeductions(itemDtos.stream().mapToLong(i -> i.getConsumedQuantity().longValue()).sum())
                .debugInfo(debug.toString())
                .items(itemDtos)
                .build();
    }

    @Transactional(readOnly = true)
    public List<LabInventoryItemDto> getLowStockReport(String labCategory) {
        List<LabInventoryItem> items = labInventoryItemRepository.findByLabCategory(labCategory);
        return items.stream()
                .filter(i -> STATUS_LOW.equals(i.getStatus()) || STATUS_CRITICAL.equals(i.getStatus()))
                .sorted(Comparator.comparing(i -> i.getStatus().equals(STATUS_CRITICAL) ? 0 : 1))
                .map(this::mapToItemDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getExpiryReport(String labCategory) {
        LocalDate sixtyDaysFromNow = LocalDate.now().plusDays(60);
        List<LabInventoryItem> items = labInventoryItemRepository.findByLabCategory(labCategory);

        return items.stream()
                .filter(i -> i.getExpiryDate() != null && i.getExpiryDate().isBefore(sixtyDaysFromNow))
                .sorted(Comparator.comparing(LabInventoryItem::getExpiryDate))
                .map(i -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("itemName", i.getItemName());
                    map.put("currentQuantity", i.getCurrentQuantity());
                    map.put("unit", i.getUnit());
                    map.put("expiryDate", i.getExpiryDate());
                    map.put("daysUntilExpiry", ChronoUnit.DAYS.between(LocalDate.now(), i.getExpiryDate()));
                    map.put("status", i.getStatus());
                    return map;
                }).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<LabInventoryTransaction> getItemTransactionHistory(Long itemId) {
        return labInventoryTransactionRepository.findByItemIdOrderByPerformedAtDesc(itemId);
    }

    // Helpers

    private void updateItemStatus(LabInventoryItem item) {
        LocalDate today = LocalDate.now();
        BigDecimal qty = item.getCurrentQuantity();
        BigDecimal min = item.getMinimumThreshold();
        LocalDate expiry = item.getExpiryDate();

        if (expiry != null && expiry.isBefore(today)) {
            item.setStatus(STATUS_EXPIRED);
        } else if (qty.compareTo(BigDecimal.ZERO) <= 0) {
            item.setStatus(STATUS_CRITICAL);
        } else if (expiry != null && ChronoUnit.DAYS.between(today, expiry) <= 7) {
            item.setStatus(STATUS_CRITICAL);
        } else if (qty.compareTo(min) <= 0) {
            item.setStatus(STATUS_LOW);
        } else if (expiry != null && ChronoUnit.DAYS.between(today, expiry) <= 30) {
            item.setStatus(STATUS_LOW);
        } else {
            item.setStatus(STATUS_SUFFICIENT);
        }
    }

    private void recordTransaction(LabInventoryItem item, String type, BigDecimal changed, BigDecimal before,
            BigDecimal after, String testCode, Long requestId, String reason, String batch) {
        LabInventoryTransaction tx = LabInventoryTransaction.builder()
                .itemId(item.getId())
                .itemName(item.getItemName())
                .labCategory(item.getLabCategory())
                .transactionType(type)
                .quantityChanged(changed)
                .quantityBefore(before)
                .quantityAfter(after)
                .testCode(testCode)
                .requestItemId(requestId)
                .reason(reason)
                .performedBy(getCurrentUsername())
                .batchNumber(batch)
                .build();
        labInventoryTransactionRepository.save(tx);
    }

    private String generateItemCode(String labCategory) {
        String labAbbr = getLabAbbreviation(labCategory);
        long count = labInventoryItemRepository.count();
        return String.format("LAB-%s-%03d", labAbbr, count + 1);
    }

    private String getLabAbbreviation(String labCategory) {
        if (labCategory == null)
            return "GEN";
        String normalized = labCategory.toUpperCase().replace(" LAB", "").trim();
        switch (normalized) {
            case "HEMATOLOGY":
                return "HEM";
            case "BIOCHEMISTRY":
                return "BIO";
            case "MICROBIOLOGY":
                return "MIC";
            case "IMMUNOLOGY":
                return "IMM";
            case "PATHOLOGY":
                return "PAT";
            default:
                return normalized.length() >= 3 ? normalized.substring(0, 3) : normalized;
        }
    }

    private LabInventoryItemDto mapToItemDto(LabInventoryItem item) {
        return LabInventoryItemDto.builder()
                .id(item.getId())
                .itemName(item.getItemName())
                .itemCode(item.getItemCode())
                .labCategory(item.getLabCategory())
                .unit(item.getUnit())
                .currentQuantity(item.getCurrentQuantity())
                .minimumThreshold(item.getMinimumThreshold())
                .reorderQuantity(item.getReorderQuantity())
                .expiryDate(item.getExpiryDate())
                .supplierName(item.getSupplierName())
                .batchNumber(item.getBatchNumber())
                .unitCost(item.getUnitCost())
                .status(item.getStatus())
                .notes(item.getNotes())
                .createdAt(item.getCreatedAt())
                .updatedAt(item.getUpdatedAt())
                .createdBy(item.getCreatedBy())
                .build();
    }

    private LabInventoryAlertDto mapToAlertDto(LabInventoryAlert alert) {
        return LabInventoryAlertDto.builder()
                .id(alert.getId())
                .itemId(alert.getItemId())
                .itemName(alert.getItemName())
                .labCategory(alert.getLabCategory())
                .alertType(alert.getAlertType())
                .alertMessage(alert.getAlertMessage())
                .currentQuantity(alert.getCurrentQuantity())
                .expiryDate(alert.getExpiryDate())
                .isAcknowledged(alert.isAcknowledged())
                .acknowledgedBy(alert.getAcknowledgedBy())
                .acknowledgedAt(alert.getAcknowledgedAt())
                .createdAt(alert.getCreatedAt())
                .build();
    }

    @Transactional
    public LabInventoryItemDto updateInventoryItem(Long itemId, UpdateInventoryItemRequest request) {
        LabInventoryItem item = labInventoryItemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item not found"));

        if (request.getItemName() != null)
            item.setItemName(request.getItemName());
        if (request.getMinimumThreshold() != null)
            item.setMinimumThreshold(request.getMinimumThreshold());
        if (request.getReorderQuantity() != null)
            item.setReorderQuantity(request.getReorderQuantity());
        if (request.getExpiryDate() != null)
            item.setExpiryDate(request.getExpiryDate());
        if (request.getSupplierName() != null)
            item.setSupplierName(request.getSupplierName());
        if (request.getNotes() != null)
            item.setNotes(request.getNotes());

        updateItemStatus(item);
        return mapToItemDto(labInventoryItemRepository.save(item));
    }
}
