package com.hms.Backend.nurse.service;

import com.hms.Backend.nurse.dto.CreateSupplyRequestDto;
import com.hms.Backend.nurse.dto.NurseSupplyItemDto;
import com.hms.Backend.nurse.dto.NurseSupplyRequestDto;
import com.hms.Backend.nurse.model.NurseSupplyRequest;
import com.hms.Backend.nurse.repository.NurseSupplyRequestRepository;
import com.hms.Backend.nurse.model.NurseInventoryItem;
import com.hms.Backend.nurse.repository.NurseInventoryRepository;
import org.springframework.transaction.annotation.Transactional;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.admin.model.InventoryItem;
import com.hms.Backend.admin.model.InventoryItemStockBatch;
import com.hms.Backend.admin.repository.InventoryItemRepository;
import com.hms.Backend.admin.repository.InventoryItemStockBatchRepository;
import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.repository.DepartmentRepository;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.ZoneId;
import java.time.LocalDateTime;
import java.util.List;
import java.util.ArrayList;
import java.util.stream.Collectors;

@Service
public class NurseSupplyRequestService {

    @Autowired
    private NurseSupplyRequestRepository requestRepository;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private MedicineStockRepository medicineStockRepository;

    @Autowired
    private NurseContextService contextService;

    @Autowired
    private InventoryItemRepository inventoryItemRepository;

    @Autowired
    private InventoryItemStockBatchRepository inventoryItemStockBatchRepository;

    @Autowired
    private AdminNotificationRepository adminNotificationRepository;

    @Autowired
    private com.hms.Backend.admin.repository.StockMovementRepository stockMovementRepository;

    @Autowired
    private NurseInventoryRepository inventoryRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    private String resolveTransferMovementType(String category) {
        return category != null && category.trim().equalsIgnoreCase("Equipment") ? "XFER" : "OUT";
    }

    private void ensureSupplyRequestAllowed(NurseContextDto context) {
        String assignment = firstPresent(
                context != null ? context.getAssignmentType() : null,
                context != null ? context.getNurseCategory() : null,
                context != null ? context.getRole() : null,
                "NURSE"
        );
        if ("HEAD_NURSE".equalsIgnoreCase(assignment)) {
            throw new RuntimeException("HEAD_NURSE is not allowed to use supply requests.");
        }
    }

    private boolean isWardMatching(String nurseWard, String requestWard) {
        if (nurseWard == null || requestWard == null) {
            return false;
        }
        
        String nWard = nurseWard.toLowerCase().trim();
        String rWard = requestWard.toLowerCase().trim();
        
        // 1. Look up the department by name or code to get its type
        String rDeptType = null;
        try {
            if (departmentRepository != null) {
                java.util.Optional<Department> deptOpt = departmentRepository.findAll().stream()
                        .filter(d -> (d.getName() != null && d.getName().equalsIgnoreCase(requestWard)) || 
                                     (d.getCode() != null && d.getCode().equalsIgnoreCase(requestWard)))
                        .findFirst();
                if (deptOpt.isPresent()) {
                    rDeptType = deptOpt.get().getType();
                }
            }
        } catch (Exception e) {
            System.err.println("Failed to resolve department type: " + e.getMessage());
        }

        // 2. Perform type-based routing
        if (rDeptType != null) {
            String normalizedType = rDeptType.toLowerCase().trim();
            
            // Outpatient & Ambulatory Care -> matches OPD nurses ("Outpatient/OPD unit")
            if (normalizedType.contains("outpatient") || normalizedType.contains("ambulatory")) {
                if (nWard.contains("outpatient") || nWard.contains("opd")) {
                    return true;
                }
            }
            
            // Surgical & Theatre Services -> matches OT nurses ("Operation Theatre unit")
            if (normalizedType.contains("surgical") || normalizedType.contains("theatre") || normalizedType.contains("operation")) {
                if (nWard.contains("operation") || nWard.contains("theatre") || nWard.contains("ot")) {
                    return true;
                }
            }
            
            // Emergency & Critical Care -> matches ICU nurses ("ICU unit")
            if (normalizedType.contains("emergency") || normalizedType.contains("critical") || normalizedType.contains("icu")) {
                if (nWard.contains("icu") || nWard.contains("critical") || nWard.contains("emergency")) {
                    return true;
                }
            }
            
            // Dressing & Wound Care Services -> matches Dressing nurses ("Dressing/Wound Care unit")
            if (normalizedType.contains("dressing") || normalizedType.contains("wound")) {
                if (nWard.contains("dressing") || nWard.contains("wound")) {
                    return true;
                }
            }
        }
        
        // 3. Fallback: match by core names (stripping unit/dept/ward suffixes)
        String nCore = nWard.replace("unit", "").replace("dept", "").replace("department", "").replace("ward", "").trim();
        String rCore = rWard.replace("unit", "").replace("dept", "").replace("department", "").replace("ward", "").trim();
        
        if (nCore.isEmpty() || rCore.isEmpty()) {
            return nWard.equals(rWard);
        }
        
        return nWard.contains(rCore) || rWard.contains(nCore) || nCore.contains(rCore) || rCore.contains(nCore);
    }



    private static final ZoneId HOSPITAL_ZONE = ZoneId.of("Asia/Colombo");

    private boolean isSupplyRequestCategory(String category) {
        if (category == null) {
            return false;
        }
        String normalized = category.trim().toLowerCase();
        return normalized.equals("equipment")
                || normalized.equals("consumable")
                || normalized.equals("consumables");
    }

    private String firstPresent(String... values) {
        for (String value : values) {
            if (value != null && !value.trim().isEmpty()) {
                return value.trim();
            }
        }
        return null;
    }

    private String resolveRequesterUnit(NurseContextDto context) {
        if (context == null) {
            return null;
        }

        String unitWard = firstPresent(
                context.getWardCode(),
                context.getAssignedWardCode(),
                context.getWardNumber(),
                context.getTargetName(),
                context.getAssignedDepartmentCode(),
                context.getAssignedDepartmentName(),
                context.getDepartmentName()
        );

        if (unitWard != null) {
            return unitWard;
        }

        if (context.getAllAssignedWardCodes() != null && !context.getAllAssignedWardCodes().isEmpty()) {
            return context.getAllAssignedWardCodes().get(0);
        }

        String role = context.getNurseCategory() != null ? context.getNurseCategory() : context.getAssignmentType();
        if ("ICU_NURSE".equals(role) || "ICU_INCHARGE_NURSE".equals(role)) {
            return "ICU unit";
        }
        if ("OT_NURSE".equals(role)) {
            return "Operation Theatre unit";
        }
        if ("DRESSING_NURSE".equals(role)) {
            return "Dressing/Wound Care unit";
        }
        if ("OUTPATIENT_NURSE".equals(role) || "OUTPATIENT_ASSISTANT_NURSE".equals(role)) {
            return "Outpatient/OPD unit";
        }
        if ("STAFF_NURSE".equals(role) || "WARD_NURSE".equals(role) || "NURSE".equals(role)) {
            return "General Nursing Unit";
        }

        return "General Nursing Unit";
    }

    private int getActiveBatchTotal(Long itemId) {
        return inventoryItemStockBatchRepository.findByInventoryItemId(itemId).stream()
                .filter(batch -> batch.getDeleted() == null || !batch.getDeleted())
                .mapToInt(batch -> batch.getQuantity() != null ? batch.getQuantity() : 0)
                .sum();
    }

    private void deductInventoryItemStock(InventoryItem item, int quantity) {
        List<InventoryItemStockBatch> activeBatches = inventoryItemStockBatchRepository.findByInventoryItemId(item.getId()).stream()
                .filter(batch -> batch.getDeleted() == null || !batch.getDeleted())
                .filter(batch -> batch.getQuantity() != null && batch.getQuantity() > 0)
                .collect(Collectors.toList());

        int availableStock = activeBatches.isEmpty()
                ? (item.getStock() != null ? item.getStock() : 0)
                : getActiveBatchTotal(item.getId());

        if (availableStock < quantity) {
            throw new RuntimeException("Insufficient stock in inventory. Available: " + availableStock);
        }

        if (activeBatches.isEmpty()) {
            item.setStock(availableStock - quantity);
            inventoryItemRepository.save(item);
            return;
        }

        int remaining = quantity;
        for (InventoryItemStockBatch batch : activeBatches) {
            if (remaining <= 0) {
                break;
            }
            int currentQty = batch.getQuantity();
            int deducted = Math.min(currentQty, remaining);
            batch.setQuantity(currentQty - deducted);
            inventoryItemStockBatchRepository.save(batch);
            remaining -= deducted;
        }

        item.setStock(getActiveBatchTotal(item.getId()));
        inventoryItemRepository.save(item);
    }

    @Transactional
    public NurseInventoryItem returnEquipmentToAdmin(Long nurseInventoryId, Integer quantity) {
        if (quantity == null || quantity <= 0) {
            throw new RuntimeException("Return quantity must be greater than zero");
        }

        NurseInventoryItem nurseItem = inventoryRepository.findById(nurseInventoryId)
                .orElseThrow(() -> new RuntimeException("Nurse inventory item not found"));

        String currentNurseId = getCurrentUserId();
        NurseContextDto context = contextService.getContextForNurse(currentNurseId);
        ensureSupplyRequestAllowed(context);

        if (nurseItem.getOwnerNurseId() != null && !nurseItem.getOwnerNurseId().equals(currentNurseId)) {
            throw new RuntimeException("You can only return equipment from your own nurse inventory.");
        }

        if (!"Equipment".equalsIgnoreCase(nurseItem.getCategory())) {
            throw new RuntimeException("Only equipment can be returned to admin inventory.");
        }

        int nurseStock = nurseItem.getCurrentStock() != null ? nurseItem.getCurrentStock() : 0;
        if (nurseStock < quantity) {
            throw new RuntimeException("Cannot return more than current nurse stock. Available: " + nurseStock);
        }

        InventoryItem adminItem = inventoryItemRepository.findAll().stream()
                .filter(item -> item.getName() != null && item.getName().equalsIgnoreCase(nurseItem.getItemName()))
                .filter(item -> item.getCategory() != null && item.getCategory().equalsIgnoreCase("Equipment"))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Matching equipment item not found in admin inventory"));

        nurseItem.setCurrentStock(nurseStock - quantity);
        int reorder = nurseItem.getReorderLevel() != null ? nurseItem.getReorderLevel() : 10;
        if (nurseItem.getCurrentStock() == 0) {
            nurseItem.setStatus("Critical");
        } else if (nurseItem.getCurrentStock() < reorder) {
            nurseItem.setStatus("Low Stock");
        } else {
            nurseItem.setStatus("In Stock");
        }
        NurseInventoryItem savedNurseItem = inventoryRepository.save(nurseItem);

        int adminStock = adminItem.getStock() != null ? adminItem.getStock() : 0;
        adminItem.setStock(adminStock + quantity);
        inventoryItemRepository.save(adminItem);

        String returnBatchId = generateReturnBatchId(adminItem);

        InventoryItemStockBatch returnBatch = new InventoryItemStockBatch();
        returnBatch.setInventoryItem(adminItem);
        returnBatch.setBatchId(returnBatchId);
        returnBatch.setQuantity(quantity);
        returnBatch.setManufacturingDate(java.time.LocalDate.now(HOSPITAL_ZONE).toString());
        returnBatch.setExpiryDate(adminItem.getExpirationDate() != null ? adminItem.getExpirationDate().toString() : "");
        returnBatch.setDeleted(false);
        inventoryItemStockBatchRepository.save(returnBatch);

        com.hms.Backend.admin.model.StockMovement movement = new com.hms.Backend.admin.model.StockMovement();
        movement.setItem(adminItem.getName());
        movement.setCategory("Equipment");
        movement.setBatchNo(returnBatch.getBatchId());
        movement.setType("XFER");
        movement.setQty(Math.abs(quantity));
        movement.setSourceTarget((nurseItem.getLocation() != null ? nurseItem.getLocation() : "Nurse Unit") + " -> Admin Store");
        movement.setUser("Nurse (Returned Equipment)");
        stockMovementRepository.save(movement);

        try {
            AdminNotification notification = new AdminNotification();
            notification.setTitle("Equipment Returned");
            notification.setMessage(quantity + " units of " + adminItem.getName()
                    + " returned from " + (nurseItem.getLocation() != null ? nurseItem.getLocation() : "Nurse Unit")
                    + " to Admin Store under Batch " + returnBatchId + ".");
            notification.setType("EQUIPMENT_RETURN");
            notification.setRead(false);
            notification.setCreatedAt(LocalDateTime.now(HOSPITAL_ZONE));
            notification.setRelatedUserId(currentNurseId);
            adminNotificationRepository.save(notification);
        } catch (Exception e) {
            System.err.println("Failed to create equipment return admin notification: " + e.getMessage());
        }

        return savedNurseItem;
    }

    @Transactional
    public NurseInventoryItem keepEquipmentInRoom(Long nurseInventoryId, Integer quantity) {
        if (quantity == null || quantity <= 0) {
            throw new RuntimeException("Quantity must be greater than zero");
        }

        NurseInventoryItem nurseItem = inventoryRepository.findById(nurseInventoryId)
                .orElseThrow(() -> new RuntimeException("Nurse inventory item not found"));

        String currentNurseId = getCurrentUserId();
        NurseContextDto context = contextService.getContextForNurse(currentNurseId);
        ensureSupplyRequestAllowed(context);

        if (nurseItem.getOwnerNurseId() != null && !nurseItem.getOwnerNurseId().equalsIgnoreCase(currentNurseId)) {
            // If assigned to nurse's ward or unassigned, associate with current nurse
            nurseItem.setOwnerNurseId(currentNurseId);
        } else if (nurseItem.getOwnerNurseId() == null) {
            nurseItem.setOwnerNurseId(currentNurseId);
        }

        if (!"Equipment".equalsIgnoreCase(nurseItem.getCategory())) {
            throw new RuntimeException("Only equipment items can be marked as kept in nurse room.");
        }

        int nurseStock = nurseItem.getCurrentStock() != null ? nurseItem.getCurrentStock() : 0;
        if (nurseStock < quantity) {
            throw new RuntimeException("Cannot keep more than current nurse stock. Available: " + nurseStock);
        }

        InventoryItem adminItem = inventoryItemRepository.findAll().stream()
                .filter(item -> item.getName() != null && item.getName().equalsIgnoreCase(nurseItem.getItemName()))
                .filter(item -> item.getCategory() != null && item.getCategory().equalsIgnoreCase("Equipment"))
                .findFirst()
                .orElse(null);

        String itemName = adminItem != null ? adminItem.getName() : nurseItem.getItemName();
        String batchNo = adminItem != null && adminItem.getSku() != null && !adminItem.getSku().isBlank()
                ? adminItem.getSku()
                : (adminItem != null && adminItem.getBatchId() != null ? adminItem.getBatchId() : "N/A");

        // 1. Deduct kept quantity from active/returnable row
        int remainingStock = nurseStock - quantity;
        nurseItem.setCurrentStock(remainingStock);
        if (remainingStock == 0) {
            nurseItem.setStatus("Critical");
        } else if (remainingStock <= (nurseItem.getReorderLevel() != null ? nurseItem.getReorderLevel() : 10)) {
            nurseItem.setStatus("Low Stock");
        } else {
            nurseItem.setStatus("In Stock");
        }
        nurseItem.setLastUpdated(LocalDateTime.now(HOSPITAL_ZONE));
        inventoryRepository.save(nurseItem);

        // 2. Find or create the permanently stored "Kept in Room" inventory row
        java.util.Optional<NurseInventoryItem> storedOpt = inventoryRepository.findAll().stream()
                .filter(i -> java.util.Objects.equals(i.getOwnerNurseId(), currentNurseId))
                .filter(i -> i.getItemName() != null && i.getItemName().equalsIgnoreCase(nurseItem.getItemName()))
                .filter(i -> "Equipment".equalsIgnoreCase(i.getCategory()))
                .filter(i -> "Kept in Room".equalsIgnoreCase(i.getStatus()))
                .findFirst();

        NurseInventoryItem storedItem;
        if (storedOpt.isPresent()) {
            storedItem = storedOpt.get();
            storedItem.setCurrentStock((storedItem.getCurrentStock() != null ? storedItem.getCurrentStock() : 0) + quantity);
            storedItem.setLastUpdated(LocalDateTime.now(HOSPITAL_ZONE));
        } else {
            storedItem = new NurseInventoryItem();
            storedItem.setItemName(nurseItem.getItemName());
            storedItem.setOwnerNurseId(currentNurseId);
            storedItem.setCategory("Equipment");
            storedItem.setCurrentStock(quantity);
            storedItem.setReorderLevel(nurseItem.getReorderLevel() != null ? nurseItem.getReorderLevel() : 10);
            storedItem.setLocation(nurseItem.getLocation() != null ? nurseItem.getLocation() : "OPD Room");
            storedItem.setStatus("Kept in Room");
            storedItem.setLastUpdated(LocalDateTime.now(HOSPITAL_ZONE));
        }
        NurseInventoryItem savedNurseItem = inventoryRepository.save(storedItem);

        String nurseDisplayName = context != null && context.getNurseName() != null && !context.getNurseName().isBlank()
                ? context.getNurseName()
                : currentNurseId;
        String roomLocation = nurseItem.getLocation() != null && !nurseItem.getLocation().isBlank()
                ? nurseItem.getLocation()
                : (context != null && context.getWardCode() != null ? context.getWardCode() : "OPD Room");

        // Log RETAINED stock movement in central ledger without double-deducting central stock
        com.hms.Backend.admin.model.StockMovement movement = new com.hms.Backend.admin.model.StockMovement();
        movement.setItem(itemName);
        movement.setCategory("Equipment");
        movement.setBatchNo(batchNo);
        movement.setType("RETAINED");
        movement.setQty(quantity);
        movement.setSourceTarget(roomLocation + " (Room Retention)");
        movement.setUser("Nurse (" + nurseDisplayName + " - Kept in Room)");
        stockMovementRepository.save(movement);

        try {
            AdminNotification notification = new AdminNotification();
            notification.setTitle("Equipment Kept in Nurse Room");
            notification.setMessage(quantity + " units of " + itemName
                    + " permanently retained in " + roomLocation + " by " + nurseDisplayName
                    + ". Recorded as RETAINED in stock movement ledger.");
            notification.setType("EQUIPMENT_KEPT");
            notification.setRead(false);
            notification.setCreatedAt(LocalDateTime.now(HOSPITAL_ZONE));
            notification.setRelatedUserId(currentNurseId);
            adminNotificationRepository.save(notification);
        } catch (Exception e) {
            System.err.println("Failed to create equipment kept admin notification: " + e.getMessage());
        }

        return savedNurseItem;
    }

    private String generateReturnBatchId(InventoryItem item) {
        String baseCode;
        if (item.getSku() != null && !item.getSku().isBlank()) {
            String sku = item.getSku().trim();
            if (sku.toUpperCase().startsWith("SKU-")) {
                baseCode = sku.substring(4).toUpperCase();
            } else {
                baseCode = sku.toUpperCase();
            }
        } else {
            String cat = item.getCategory() != null ? item.getCategory().toLowerCase() : "equ";
            String catCode = "EQU";
            if (cat.contains("med")) {
                catCode = "MED";
            } else if (cat.contains("con")) {
                catCode = "CON";
            } else if (cat.contains("equ")) {
                catCode = "EQU";
            } else if (cat.length() >= 3) {
                catCode = cat.substring(0, 3).toUpperCase();
            }
            String itemCode = String.format("%03d", item.getId() != null ? item.getId() : 1);
            baseCode = catCode + "-" + itemCode;
        }

        String prefix = "RETURN-" + baseCode;

        List<InventoryItemStockBatch> batches = inventoryItemStockBatchRepository.findByInventoryItemId(item.getId());
        int maxBatch = 0;
        for (InventoryItemStockBatch b : batches) {
            if (b.getBatchId() != null) {
                String bid = b.getBatchId().toUpperCase();
                if (bid.startsWith(prefix) || bid.startsWith("RETUN-" + baseCode)) {
                    int lastB = bid.lastIndexOf("-B");
                    if (lastB != -1 && lastB + 2 < bid.length()) {
                        try {
                            int num = Integer.parseInt(bid.substring(lastB + 2));
                            if (num > maxBatch) {
                                maxBatch = num;
                            }
                        } catch (NumberFormatException ignored) {}
                    }
                }
            }
        }
        return prefix + "-B" + (maxBatch + 1);
    }

    private String getCurrentUserId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    public List<NurseSupplyItemDto> getAvailableItems() {
        try {
            NurseContextDto context = contextService.getContextForNurse(getCurrentUserId());
            ensureSupplyRequestAllowed(context);
        } catch (Exception e) {
            if (e.getMessage() != null && e.getMessage().contains("HEAD_NURSE")) {
                throw e;
            }
        }

        List<InventoryItem> items = inventoryItemRepository.findAll();
        List<NurseSupplyItemDto> result = new ArrayList<>();
        
        for (InventoryItem item : items) {
            if (!isSupplyRequestCategory(item.getCategory())) {
                continue;
            }
            NurseSupplyItemDto dto = new NurseSupplyItemDto();
            dto.setId(item.getId());
            dto.setName(item.getName());
            dto.setCategory(item.getCategory());
            dto.setUnit(item.getUnit());
            int totalStock = item.getStock() != null ? item.getStock() : 0;
            dto.setAvailableStock(totalStock);
            dto.setLowStock(totalStock < 10);
            result.add(dto);
        }
        
        return result;
    }


    public NurseSupplyRequestDto createRequest(CreateSupplyRequestDto dto) {
        String nurseId = getCurrentUserId();
        contextService.requireActiveDuty(nurseId);
        NurseContextDto context = contextService.getContextForNurse(nurseId);

        String currentRole = firstPresent(context.getNurseCategory(), context.getAssignmentType(), context.getRole(), "NURSE");
        ensureSupplyRequestAllowed(context);
        
        if (dto.getQuantity() == null || dto.getQuantity() <= 0) {
            throw new RuntimeException("Quantity must be greater than zero");
        }
        if (dto.getReason() == null || dto.getReason().trim().isEmpty()) {
            throw new RuntimeException("Reason is required");
        }
        
        // Find inventory item name directly to avoid full entity mapping which crashes on bad dates
        InventoryItem requestedItem = inventoryItemRepository.findById(dto.getItemId())
            .orElseThrow(() -> new RuntimeException("Item not found in inventory"));
        if (!isSupplyRequestCategory(requestedItem.getCategory())) {
            throw new RuntimeException("Only Equipment and Consumables can be requested from this page.");
        }
        String medicineName = requestedItem.getName();

        
        NurseSupplyRequest request = new NurseSupplyRequest();
        request.setItemId(dto.getItemId());
        request.setItemName(medicineName);
        request.setRequestedQuantity(dto.getQuantity());
        request.setReason(dto.getReason());
        request.setPriority(dto.getPriority() != null ? dto.getPriority() : "ROUTINE");
        
        request.setRequesterNurseId(nurseId);
        request.setRequesterName(context.getNurseName());
        request.setRequesterRole(currentRole);
        
        String unitWard = resolveRequesterUnit(context);
        
        if (unitWard == null || unitWard.trim().isEmpty()) {
            throw new RuntimeException("Cannot resolve assigned unit/ward for requester context.");
        }
        
        request.setWardCode(unitWard);
        request.setRequestedAt(LocalDateTime.now(HOSPITAL_ZONE));
        request.setStatus("PENDING");
        
        request = requestRepository.save(request);

        try {
            AdminNotification notification = new AdminNotification();
            notification.setTitle("New Stock Request");
            notification.setMessage(request.getRequesterName() + " (" + request.getRequesterRole() + ") requested " 
                + request.getRequestedQuantity() + " units of " + request.getItemName() + " for " + request.getWardCode());
            notification.setType("STOCK_REQUEST");
            notification.setRead(false);
            notification.setCreatedAt(LocalDateTime.now(HOSPITAL_ZONE));
            notification.setRelatedUserId(request.getRequesterNurseId());
            adminNotificationRepository.save(notification);
        } catch (Exception e) {
            System.err.println("Failed to create admin notification: " + e.getMessage());
        }

        return mapToDto(request);
    }

    
    public List<NurseSupplyRequestDto> getMyRequests() {
        String currentNurseId = getCurrentUserId();
        NurseContextDto context = null;
        try {
            context = contextService.getContextForNurse(currentNurseId);
            ensureSupplyRequestAllowed(context);
        } catch (Exception e) {
            if (e.getMessage() != null && e.getMessage().contains("HEAD_NURSE")) {
                throw e;
            }
            // Ignore context fetching errors (e.g. for non-nurse users running API checks)
        }

        return requestRepository.findAllByOrderByRequestedAtDesc().stream()
                .filter(req -> currentNurseId.equals(req.getRequesterNurseId()))
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public NurseSupplyRequestDto createDirectTransfer(Long itemId, String itemName, Integer quantity, String wardCode, String username) {
        // 1. Deduct stock from admin inventory
        InventoryItem item = inventoryItemRepository.findById(itemId)
                .orElseThrow(() -> new RuntimeException("Inventory item not found"));
                
        deductInventoryItemStock(item, quantity);

        // 2. Save direct transfer request record as APPROVED
        NurseSupplyRequest request = new NurseSupplyRequest();
        request.setItemId(itemId);
        request.setItemName(itemName);
        request.setRequestedQuantity(quantity);
        request.setApprovedQuantity(quantity);
        request.setReason("Direct allocation by Admin");
        request.setPriority("ROUTINE");
        request.setRequesterNurseId("ADMIN");
        request.setRequesterName("Admin");
        request.setRequesterRole("ADMIN");
        request.setWardCode(wardCode);
        request.setRequestedAt(LocalDateTime.now(HOSPITAL_ZONE));
        request.setStatus("APPROVED");
        request.setProcessedBy(username);
        request.setProcessedAt(LocalDateTime.now(HOSPITAL_ZONE));
        NurseSupplyRequest savedRequest = requestRepository.save(request);

        // 3. Add quantity to destination ward's inventory
        updateNurseInventory(itemName, item.getCategory(), quantity, wardCode, null);

        // 4. Log central StockMovement record
        com.hms.Backend.admin.model.StockMovement movement = new com.hms.Backend.admin.model.StockMovement();
        movement.setItem(itemName);
        movement.setCategory(item.getCategory() != null ? item.getCategory() : "Consumables");
        movement.setBatchNo(item.getBatchId() != null ? item.getBatchId() : (item.getSku() != null ? item.getSku() : "N/A"));
        movement.setType(resolveTransferMovementType(item.getCategory()));
        movement.setQty(-Math.abs(quantity));
        movement.setSourceTarget(wardCode);
        movement.setUser("Admin (Stock Transfer)");
        stockMovementRepository.save(movement);
        
        return mapToDto(savedRequest);
    }

    public List<com.hms.Backend.admin.model.StockMovement> getWardStockMovements() {
        String currentNurseId = getCurrentUserId();
        NurseContextDto context = null;
        try {
            context = contextService.getContextForNurse(currentNurseId);
        } catch (Exception e) {}
        
        String unitWard = null;
        if (context != null) {
            String role = context.getNurseCategory();
            if ("WARD_INCHARGE_NURSE".equals(role)) {
                unitWard = context.getWardCode() != null ? context.getWardCode() : 
                           (context.getAssignedWardCode() != null ? context.getAssignedWardCode() : 
                           (context.getWardNumber() != null ? context.getWardNumber() : null));
            } else if ("ICU_NURSE".equals(role)) {
                unitWard = "ICU unit";
            } else if ("OT_NURSE".equals(role)) {
                unitWard = "Operation Theatre unit";
            } else if ("DRESSING_NURSE".equals(role)) {
                unitWard = "Dressing/Wound Care unit";
            } else if ("OUTPATIENT_NURSE".equals(role)) {
                unitWard = "Outpatient/OPD unit";
            }
        }
        
        final String finalUnitWard = unitWard;
        List<com.hms.Backend.admin.model.StockMovement> allMovements = stockMovementRepository.findAllByOrderByDateTimeDesc();
        
        return allMovements.stream()
                .filter(m -> isWardMatching(finalUnitWard, m.getSourceTarget()))
                .collect(Collectors.toList());
    }

    public List<NurseSupplyRequestDto> getPendingRequests() {
        return requestRepository.findAll().stream()
                .filter(req -> "PENDING".equalsIgnoreCase(req.getStatus()))
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public NurseSupplyRequestDto approveRequest(Long id, Integer approvedQty, String username) {
        NurseSupplyRequest request = requestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Request not found"));
                
        // 1. Deduct the stock of the InventoryItem
        InventoryItem item = inventoryItemRepository.findById(request.getItemId())
                .orElseThrow(() -> new RuntimeException("Inventory item not found"));
                
        deductInventoryItemStock(item, approvedQty);

        request.setStatus("APPROVED");
        request.setApprovedQuantity(approvedQty);
        request.setProcessedBy(username);
        request.setProcessedAt(LocalDateTime.now(HOSPITAL_ZONE));
        NurseSupplyRequest savedRequest = requestRepository.save(request);

        // 2. Add quantity to selected nurse unit's inventory
        updateNurseInventory(request.getItemName(), item.getCategory(), approvedQty, request.getWardCode(), request.getRequesterNurseId());

        // 3. Log central StockMovement record
        com.hms.Backend.admin.model.StockMovement movement = new com.hms.Backend.admin.model.StockMovement();
        movement.setItem(request.getItemName());
        movement.setCategory(item.getCategory() != null ? item.getCategory() : "Consumables");
        movement.setBatchNo(item.getBatchId() != null ? item.getBatchId() : (item.getSku() != null ? item.getSku() : "N/A"));
        movement.setType(resolveTransferMovementType(item.getCategory()));
        movement.setQty(-Math.abs(approvedQty));
        movement.setSourceTarget(request.getWardCode() != null ? request.getWardCode() : "Nurse Unit");
        movement.setUser("Admin (Approved Request)");
        stockMovementRepository.save(movement);

        return mapToDto(savedRequest);
    }

    private void updateNurseInventory(String itemName, String category, Integer quantity, String wardCode, String ownerNurseId) {
        String normalizedCategory = category != null ? category : "Consumables";

        // Find existing active stock row in nurse_inventory matching itemName, category, and wardCode (location)
        java.util.Optional<NurseInventoryItem> existingItemOpt = inventoryRepository.findAll().stream()
                .filter(i -> (ownerNurseId != null ? (i.getOwnerNurseId() == null || java.util.Objects.equals(i.getOwnerNurseId(), ownerNurseId)) : true))
                .filter(i -> i.getItemName() != null && i.getItemName().equalsIgnoreCase(itemName))
                .filter(i -> i.getCategory() != null && i.getCategory().equalsIgnoreCase(normalizedCategory))
                .filter(i -> !"Kept in Room".equalsIgnoreCase(i.getStatus()))
                .filter(i -> isWardMatching(wardCode, i.getLocation()))
                .findFirst();
                
        NurseInventoryItem nurseItem;
        if (existingItemOpt.isPresent()) {
            nurseItem = existingItemOpt.get();
            int newStock = (nurseItem.getCurrentStock() != null ? nurseItem.getCurrentStock() : 0) + quantity;
            nurseItem.setCurrentStock(newStock);
            nurseItem.setLastUpdated(LocalDateTime.now());
            if (ownerNurseId != null && (nurseItem.getOwnerNurseId() == null || nurseItem.getOwnerNurseId().trim().isEmpty())) {
                nurseItem.setOwnerNurseId(ownerNurseId);
            }
            if (wardCode != null && (nurseItem.getLocation() == null || nurseItem.getLocation().trim().isEmpty())) {
                nurseItem.setLocation(wardCode);
            }
            
            int reorder = nurseItem.getReorderLevel() != null ? nurseItem.getReorderLevel() : 10;
            if (newStock == 0) {
                nurseItem.setStatus("Critical");
            } else if (newStock < reorder) {
                nurseItem.setStatus("Low Stock");
            } else {
                nurseItem.setStatus("In Stock");
            }
        } else {
            nurseItem = new NurseInventoryItem();
            nurseItem.setItemName(itemName);
            nurseItem.setOwnerNurseId(ownerNurseId);
            nurseItem.setCategory(normalizedCategory);
            nurseItem.setCurrentStock(quantity);
            nurseItem.setReorderLevel(10);
            nurseItem.setLocation(wardCode);
            nurseItem.setStatus(quantity > 10 ? "In Stock" : "Low Stock");
            nurseItem.setLastUpdated(LocalDateTime.now());
        }
        inventoryRepository.save(nurseItem);
    }

    public NurseSupplyRequestDto rejectRequest(Long id, String remarks, String username) {
        NurseSupplyRequest request = requestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Request not found"));
        request.setStatus("REJECTED");
        request.setPharmacistRemarks(remarks);
        request.setProcessedBy(username);
        request.setProcessedAt(LocalDateTime.now(HOSPITAL_ZONE));
        return mapToDto(requestRepository.save(request));
    }

    public NurseSupplyRequestDto cancelRequest(Long id) {
        NurseSupplyRequest request = requestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Request not found"));
                
        String nurseId = getCurrentUserId();
        if (!nurseId.equals(request.getRequesterNurseId())) {
            throw new RuntimeException("Unauthorized: You can only cancel your own requests.");
        }
        
        if (!"PENDING".equalsIgnoreCase(request.getStatus())) {
            throw new RuntimeException("Only PENDING requests can be cancelled.");
        }
        
        request.setStatus("CANCELLED");
        request.setProcessedBy(nurseId);
        request.setProcessedAt(LocalDateTime.now(HOSPITAL_ZONE));
        
        return mapToDto(requestRepository.save(request));
    }

    
    private NurseSupplyRequestDto mapToDto(NurseSupplyRequest req) {
        NurseSupplyRequestDto dto = new NurseSupplyRequestDto();
        dto.setId(req.getId());
        dto.setItemId(req.getItemId());
        dto.setItemName(req.getItemName());
        dto.setRequestedQuantity(req.getRequestedQuantity());
        dto.setReason(req.getReason());
        dto.setPriority(req.getPriority());
        dto.setRequesterNurseId(req.getRequesterNurseId());
        dto.setRequesterName(req.getRequesterName());
        dto.setRequesterRole(req.getRequesterRole());
        dto.setWardCode(req.getWardCode());
        dto.setRequestedAt(req.getRequestedAt());
        dto.setStatus(req.getStatus());
        dto.setPharmacistRemarks(req.getPharmacistRemarks());
        dto.setApprovedQuantity(req.getApprovedQuantity());
        dto.setIssuedQuantity(req.getIssuedQuantity());
        dto.setProcessedBy(req.getProcessedBy());
        dto.setProcessedAt(req.getProcessedAt());
        return dto;
    }
}
