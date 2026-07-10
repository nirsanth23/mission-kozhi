package com.hms.Backend.nurse.service;

import com.hms.Backend.nurse.dto.CreateSupplyRequestDto;
import com.hms.Backend.nurse.dto.NurseSupplyItemDto;
import com.hms.Backend.nurse.dto.NurseSupplyRequestDto;
import com.hms.Backend.nurse.model.NurseSupplyRequest;
import com.hms.Backend.nurse.repository.NurseSupplyRequestRepository;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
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

    private static final ZoneId HOSPITAL_ZONE = ZoneId.of("Asia/Colombo");
    private static final Set<String> ALLOWED_ROLES = Set.of(
        "WARD_INCHARGE_NURSE", "ICU_NURSE", "OT_NURSE", "DRESSING_NURSE", "OUTPATIENT_NURSE"
    );

    private String getCurrentUserId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    public List<NurseSupplyItemDto> getAvailableItems() {
        List<Object[]> results = medicineRepository.getAvailableItemsWithStock();
        List<NurseSupplyItemDto> result = new ArrayList<>();
        
        for (Object[] row : results) {
            NurseSupplyItemDto dto = new NurseSupplyItemDto();
            dto.setId(((Number) row[0]).longValue());
            dto.setName((String) row[1]);
            dto.setCategory((String) row[2]);
            dto.setUnit((String) row[3]);
            int totalStock = ((Number) row[4]).intValue();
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
        
        // Find medicine name directly to avoid full entity mapping which crashes on bad dates
        String medicineName = medicineRepository.findNameById(dto.getItemId())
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
        return mapToDto(request);
    }
    
    public List<NurseSupplyRequestDto> getMyRequests() {
        String currentNurseId = getCurrentUserId();
        return requestRepository.findAllByOrderByRequestedAtDesc().stream()
                .filter(req -> currentNurseId.equals(req.getRequesterNurseId()))
                .map(this::mapToDto)
                .collect(Collectors.toList());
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
