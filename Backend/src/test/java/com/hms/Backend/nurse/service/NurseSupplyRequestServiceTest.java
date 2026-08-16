package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.model.InventoryItem;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.repository.InventoryItemRepository;
import com.hms.Backend.admin.repository.StockMovementRepository;
import com.hms.Backend.admin.repository.InventoryItemStockBatchRepository;
import com.hms.Backend.admin.model.InventoryItemStockBatch;
import com.hms.Backend.nurse.dto.CreateSupplyRequestDto;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.dto.NurseSupplyRequestDto;
import com.hms.Backend.nurse.model.NurseInventoryItem;
import com.hms.Backend.nurse.model.NurseSupplyRequest;
import com.hms.Backend.nurse.repository.NurseInventoryRepository;
import com.hms.Backend.nurse.repository.NurseSupplyRequestRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class NurseSupplyRequestServiceTest {

    @InjectMocks
    private NurseSupplyRequestService nurseSupplyRequestService;

    @Mock private NurseSupplyRequestRepository requestRepository;
    @Mock private NurseContextService contextService;
    @Mock private InventoryItemRepository inventoryItemRepository;
    @Mock private AdminNotificationRepository adminNotificationRepository;
    @Mock private StockMovementRepository stockMovementRepository;
    @Mock private NurseInventoryRepository inventoryRepository;
    @Mock private DepartmentRepository departmentRepository;
    @Mock private InventoryItemStockBatchRepository inventoryItemStockBatchRepository;

    @Mock private SecurityContext securityContext;
    @Mock private Authentication authentication;

    private static final String NURSE_USER = "nurse123";

    @BeforeEach
    void setUp() {
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockLoggedInUser(String username) {
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(username);
    }

    @Test
    void testCreateRequest_Success() {
        mockLoggedInUser(NURSE_USER);

        NurseContextDto contextDto = new NurseContextDto();
        contextDto.setNurseCategory("WARD_INCHARGE_NURSE");
        contextDto.setNurseName("Alice Nurse");
        contextDto.setWardCode("WARD_B");

        CreateSupplyRequestDto dto = new CreateSupplyRequestDto();
        dto.setItemId(10L);
        dto.setQuantity(5);
        dto.setReason("Emergency stock needed");
        dto.setPriority("HIGH");

        InventoryItem item = new InventoryItem();
        item.setId(10L);
        item.setName("Paracetamol 500mg");
        item.setStock(50);
        item.setCategory("Equipment");

        when(contextService.getContextForNurse(NURSE_USER)).thenReturn(contextDto);
        when(inventoryItemRepository.findById(10L)).thenReturn(Optional.of(item));
        when(requestRepository.save(any(NurseSupplyRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        NurseSupplyRequestDto result = nurseSupplyRequestService.createRequest(dto);

        assertNotNull(result);
        assertEquals("Paracetamol 500mg", result.getItemName());
        assertEquals(5, result.getRequestedQuantity());
        assertEquals("PENDING", result.getStatus());
        assertEquals("WARD_B", result.getWardCode());

        verify(requestRepository, times(1)).save(any(NurseSupplyRequest.class));
        verify(adminNotificationRepository, times(1)).save(any(AdminNotification.class));
    }

    @Test
    void testCreateRequest_UnauthorizedRole_ThrowsException() {
        mockLoggedInUser(NURSE_USER);

        NurseContextDto contextDto = new NurseContextDto();
        contextDto.setNurseCategory("HEAD_NURSE"); // Not allowed role

        CreateSupplyRequestDto dto = new CreateSupplyRequestDto();

        when(contextService.getContextForNurse(NURSE_USER)).thenReturn(contextDto);

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            nurseSupplyRequestService.createRequest(dto);
        });

        assertTrue(ex.getMessage().contains("is not allowed to use supply requests."));
        verify(requestRepository, never()).save(any(NurseSupplyRequest.class));
    }

    @Test
    void testCreateRequest_InvalidQuantity_ThrowsException() {
        mockLoggedInUser(NURSE_USER);

        NurseContextDto contextDto = new NurseContextDto();
        contextDto.setNurseCategory("WARD_INCHARGE_NURSE");

        CreateSupplyRequestDto dto = new CreateSupplyRequestDto();
        dto.setQuantity(0); // Invalid quantity

        when(contextService.getContextForNurse(NURSE_USER)).thenReturn(contextDto);

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            nurseSupplyRequestService.createRequest(dto);
        });

        assertEquals("Quantity must be greater than zero", ex.getMessage());
    }

    @Test
    void testCreateRequest_EmptyReason_ThrowsException() {
        mockLoggedInUser(NURSE_USER);

        NurseContextDto contextDto = new NurseContextDto();
        contextDto.setNurseCategory("WARD_INCHARGE_NURSE");

        CreateSupplyRequestDto dto = new CreateSupplyRequestDto();
        dto.setQuantity(10);
        dto.setReason("  "); // Empty reason

        when(contextService.getContextForNurse(NURSE_USER)).thenReturn(contextDto);

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            nurseSupplyRequestService.createRequest(dto);
        });

        assertEquals("Reason is required", ex.getMessage());
    }

    @Test
    void testCreateRequest_UnresolvedWard_DefaultsToGeneralNursingUnit() {
        mockLoggedInUser(NURSE_USER);

        NurseContextDto contextDto = new NurseContextDto();
        contextDto.setNurseCategory("WARD_INCHARGE_NURSE");
        contextDto.setWardCode(null); // Unresolved ward

        CreateSupplyRequestDto dto = new CreateSupplyRequestDto();
        dto.setItemId(10L);
        dto.setQuantity(10);
        dto.setReason("Stock refill");

        InventoryItem item = new InventoryItem();
        item.setId(10L);
        item.setName("Paracetamol 500mg");
        item.setCategory("Equipment");

        when(contextService.getContextForNurse(NURSE_USER)).thenReturn(contextDto);
        when(inventoryItemRepository.findById(10L)).thenReturn(Optional.of(item));
        when(requestRepository.save(any(NurseSupplyRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        NurseSupplyRequestDto result = nurseSupplyRequestService.createRequest(dto);

        assertNotNull(result);
        assertEquals("General Nursing Unit", result.getWardCode());
    }

    @Test
    void testCreateDirectTransfer_Success() {
        InventoryItem item = new InventoryItem();
        item.setId(10L);
        item.setName("Surgical Gloves");
        item.setStock(100);
        item.setCategory("Consumables");
        item.setBatchId("BATCH-123");

        InventoryItemStockBatch batch = new InventoryItemStockBatch();
        batch.setQuantity(100);
        
        when(inventoryItemStockBatchRepository.findByInventoryItemId(10L)).thenReturn(Collections.singletonList(batch));
        when(inventoryItemRepository.findById(10L)).thenReturn(Optional.of(item));
        when(requestRepository.save(any(NurseSupplyRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        NurseSupplyRequestDto result = nurseSupplyRequestService.createDirectTransfer(
                10L, "Surgical Gloves", 30, "WARD_A", "admin_user"
        );

        assertNotNull(result);
        assertEquals(70, item.getStock()); // Stock deducted (100 - 30)
        assertEquals("APPROVED", result.getStatus());
        assertEquals("WARD_A", result.getWardCode());

        verify(inventoryItemRepository, times(1)).save(item);
        verify(requestRepository, times(1)).save(any(NurseSupplyRequest.class));
        verify(inventoryRepository, times(1)).save(any(NurseInventoryItem.class));
        verify(stockMovementRepository, times(1)).save(any(com.hms.Backend.admin.model.StockMovement.class));
    }

    @Test
    void testCreateDirectTransfer_InsufficientStock_ThrowsException() {
        InventoryItem item = new InventoryItem();
        item.setId(10L);
        item.setStock(15); // Available stock is 15

        InventoryItemStockBatch batch = new InventoryItemStockBatch();
        batch.setQuantity(15);

        when(inventoryItemStockBatchRepository.findByInventoryItemId(10L)).thenReturn(Collections.singletonList(batch));
        when(inventoryItemRepository.findById(10L)).thenReturn(Optional.of(item));

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            nurseSupplyRequestService.createDirectTransfer(
                    10L, "Surgical Gloves", 20, "WARD_A", "admin_user" // Requesting 20
            );
        });

        assertEquals("Insufficient stock in inventory. Available: 15", ex.getMessage());
        verify(inventoryItemRepository, never()).save(any(InventoryItem.class));
    }

    @Test
    void testApproveRequest_Success() {
        NurseSupplyRequest request = new NurseSupplyRequest();
        request.setId(5L);
        request.setItemId(10L);
        request.setItemName("Syringes");
        request.setRequestedQuantity(20);
        request.setWardCode("WARD_B");
        request.setStatus("PENDING");

        InventoryItem item = new InventoryItem();
        item.setId(10L);
        item.setStock(50);
        item.setCategory("Equipment");

        InventoryItemStockBatch batch = new InventoryItemStockBatch();
        batch.setQuantity(50);

        when(inventoryItemStockBatchRepository.findByInventoryItemId(10L)).thenReturn(Collections.singletonList(batch));
        when(requestRepository.findById(5L)).thenReturn(Optional.of(request));
        when(inventoryItemRepository.findById(10L)).thenReturn(Optional.of(item));
        when(requestRepository.save(any(NurseSupplyRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        NurseSupplyRequestDto result = nurseSupplyRequestService.approveRequest(5L, 20, "pharmacist_user");

        assertNotNull(result);
        assertEquals(30, item.getStock()); // Deducted (50 - 20)
        assertEquals("APPROVED", result.getStatus());
        assertEquals(20, result.getApprovedQuantity());

        verify(inventoryItemRepository, times(1)).save(item);
        verify(requestRepository, times(1)).save(request);
        verify(inventoryRepository, times(1)).save(any(NurseInventoryItem.class));
        verify(stockMovementRepository, times(1)).save(any(com.hms.Backend.admin.model.StockMovement.class));
    }

    @Test
    void testApproveRequest_InsufficientStock_ThrowsException() {
        NurseSupplyRequest request = new NurseSupplyRequest();
        request.setId(5L);
        request.setItemId(10L);
        request.setRequestedQuantity(20);

        InventoryItem item = new InventoryItem();
        item.setId(10L);
        item.setStock(5); // Stock is 5

        InventoryItemStockBatch batch = new InventoryItemStockBatch();
        batch.setQuantity(5);

        when(inventoryItemStockBatchRepository.findByInventoryItemId(10L)).thenReturn(Collections.singletonList(batch));
        when(requestRepository.findById(5L)).thenReturn(Optional.of(request));
        when(inventoryItemRepository.findById(10L)).thenReturn(Optional.of(item));

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            nurseSupplyRequestService.approveRequest(5L, 10, "pharmacist_user"); // Approve 10
        });

        assertEquals("Insufficient stock in inventory. Available: 5", ex.getMessage());
        verify(inventoryItemRepository, never()).save(any(InventoryItem.class));
    }

    @Test
    void testRejectRequest_Success() {
        NurseSupplyRequest request = new NurseSupplyRequest();
        request.setId(5L);
        request.setStatus("PENDING");

        when(requestRepository.findById(5L)).thenReturn(Optional.of(request));
        when(requestRepository.save(any(NurseSupplyRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        NurseSupplyRequestDto result = nurseSupplyRequestService.rejectRequest(5L, "Not needed at this time", "pharmacist_user");

        assertNotNull(result);
        assertEquals("REJECTED", result.getStatus());
        assertEquals("Not needed at this time", request.getPharmacistRemarks());
        verify(requestRepository, times(1)).save(request);
    }
}
