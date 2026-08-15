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
import com.hms.Backend.admin.repository.InventoryItemRepository;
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
import java.util.Set;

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
    private static final Set<String> ALLOWED_ROLES = Set.of(
        "WARD_INCHARGE_NURSE", "ICU_NURSE", "OT_NURSE", "DRESSING_NURSE", "OUTPATIENT_NURSE",
        "STAFF_NURSE", "WARD_NURSE", "ICU_INCHARGE_NURSE", "OUTPATIENT_ASSISTANT_NURSE"
    );

    private String getCurrentUserId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    public List<NurseSupplyItemDto> getAvailableItems() {
        List<InventoryItem> items = inventoryItemRepository.findAll();
        List<NurseSupplyItemDto> result = new ArrayList<>();
        
        for (InventoryItem item : items) {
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
        NurseContextDto context = contextService.getContextForNurse(nurseId);
        String currentRole = context.getNurseCategory(); // e.g. WARD_INCHARGE_NURSE
        
        if (!ALLOWED_ROLES.contains(currentRole)) {
            throw new RuntimeException("Unauthorized: Role " + currentRole + " is not allowed to request supplies.");
        }
        
        if (dto.getQuantity() == null || dto.getQuantity() <= 0) {
            throw new RuntimeException("Quantity must be greater than zero");
        }
        if (dto.getReason() == null || dto.getReason().trim().isEmpty()) {
            throw new RuntimeException("Reason is required");
        }
        
        // Find inventory item name directly to avoid full entity mapping which crashes on bad dates
        String medicineName = inventoryItemRepository.findById(dto.getItemId())
            .map(InventoryItem::getName)
            .orElseThrow(() -> new RuntimeException("Item not found in inventory"));

        
        NurseSupplyRequest request = new NurseSupplyRequest();
        request.setItemId(dto.getItemId());
        request.setItemName(medicineName);
        request.setRequestedQuantity(dto.getQuantity());
        request.setReason(dto.getReason());
        request.setPriority(dto.getPriority() != null ? dto.getPriority() : "ROUTINE");
        
        request.setRequesterNurseId(nurseId);
        request.setRequesterName(context.getNurseName());
        request.setRequesterRole(currentRole);
        
        String unitWard = null;
        if ("WARD_INCHARGE_NURSE".equals(currentRole)) {
            unitWard = context.getWardCode() != null ? context.getWardCode() : 
                       (context.getAssignedWardCode() != null ? context.getAssignedWardCode() : 
                       (context.getWardNumber() != null ? context.getWardNumber() : null));
        } else if ("ICU_NURSE".equals(currentRole)) {
            unitWard = "ICU unit";
        } else if ("OT_NURSE".equals(currentRole)) {
            unitWard = "Operation Theatre unit";
        } else if ("DRESSING_NURSE".equals(currentRole)) {
            unitWard = "Dressing/Wound Care unit";
        } else if ("OUTPATIENT_NURSE".equals(currentRole)) {
            unitWard = "Outpatient/OPD unit";
        }
        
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
        } catch (Exception e) {
            // Ignore context fetching errors (e.g. for non-nurse users running API checks)
        }
        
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
        
        return requestRepository.findAllByOrderByRequestedAtDesc().stream()
                .filter(req -> currentNurseId.equals(req.getRequesterNurseId()) || 
                              isWardMatching(finalUnitWard, req.getWardCode()))
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public NurseSupplyRequestDto createDirectTransfer(Long itemId, String itemName, Integer quantity, String wardCode, String username) {
        // 1. Deduct stock from admin inventory
        InventoryItem item = inventoryItemRepository.findById(itemId)
                .orElseThrow(() -> new RuntimeException("Inventory item not found"));
                
        int currentStock = item.getStock() != null ? item.getStock() : 0;
        if (currentStock < quantity) {
            throw new RuntimeException("Insufficient stock in inventory. Available: " + currentStock);
        }
        item.setStock(currentStock - quantity);
        inventoryItemRepository.save(item);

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
        updateNurseInventory(itemName, item.getCategory(), quantity, wardCode);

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
                
        int currentStock = item.getStock() != null ? item.getStock() : 0;
        if (currentStock < approvedQty) {
            throw new RuntimeException("Insufficient stock in inventory. Available: " + currentStock);
        }
        item.setStock(currentStock - approvedQty);
        inventoryItemRepository.save(item);

        request.setStatus("APPROVED");
        request.setApprovedQuantity(approvedQty);
        request.setProcessedBy(username);
        request.setProcessedAt(LocalDateTime.now(HOSPITAL_ZONE));
        NurseSupplyRequest savedRequest = requestRepository.save(request);

        // 2. Add quantity to selected nurse unit's inventory
        updateNurseInventory(request.getItemName(), item.getCategory(), approvedQty, request.getWardCode());

        // 3. Log central StockMovement record
        com.hms.Backend.admin.model.StockMovement movement = new com.hms.Backend.admin.model.StockMovement();
        movement.setItem(request.getItemName());
        movement.setCategory(item.getCategory() != null ? item.getCategory() : "Consumables");
        movement.setBatchNo(item.getBatchId() != null ? item.getBatchId() : (item.getSku() != null ? item.getSku() : "N/A"));
        movement.setType(resolveTransferMovementType(item.getCategory()));
        movement.setQty(-Math.abs(approvedQty));
        movement.setSourceTarget("Pharmacy (" + request.getWardCode() + ")");
        movement.setUser("Admin (Approved Request)");
        stockMovementRepository.save(movement);

        return mapToDto(savedRequest);
    }

    private void updateNurseInventory(String itemName, String category, Integer quantity, String wardCode) {
        // Find existing stock row in nurse_inventory matching itemName and wardCode (location)
        java.util.Optional<NurseInventoryItem> existingItemOpt = inventoryRepository.findAll().stream()
                .filter(i -> i.getItemName().equalsIgnoreCase(itemName) && 
                            isWardMatching(wardCode, i.getLocation()))
                .findFirst();
                
        NurseInventoryItem nurseItem;
        if (existingItemOpt.isPresent()) {
            nurseItem = existingItemOpt.get();
            int newStock = (nurseItem.getCurrentStock() != null ? nurseItem.getCurrentStock() : 0) + quantity;
            nurseItem.setCurrentStock(newStock);
            nurseItem.setLastUpdated(LocalDateTime.now());
            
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
            nurseItem.setCategory(category != null ? category : "Consumables");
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
