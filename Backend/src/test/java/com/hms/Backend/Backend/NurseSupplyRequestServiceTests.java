package com.hms.Backend.Backend;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.hms.Backend.nurse.service.NurseSupplyRequestService;
import com.hms.Backend.nurse.repository.NurseSupplyRequestRepository;
import com.hms.Backend.nurse.repository.NurseInventoryRepository;
import com.hms.Backend.nurse.model.NurseSupplyRequest;
import com.hms.Backend.nurse.dto.NurseSupplyRequestDto;
import com.hms.Backend.admin.model.InventoryItem;
import com.hms.Backend.admin.repository.InventoryItemRepository;
import com.hms.Backend.admin.repository.StockMovementRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.repository.InventoryItemStockBatchRepository;
import com.hms.Backend.admin.model.InventoryItemStockBatch;
import java.util.Collections;

import java.util.ArrayList;
import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class NurseSupplyRequestServiceTests {

    @InjectMocks
    private NurseSupplyRequestService service;

    @Mock
    private NurseSupplyRequestRepository requestRepository;

    @Mock
    private InventoryItemRepository inventoryItemRepository;

    @Mock
    private NurseInventoryRepository inventoryRepository;

    @Mock
    private StockMovementRepository stockMovementRepository;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private InventoryItemStockBatchRepository inventoryItemStockBatchRepository;

    @Test
    void testApproveRequestFailsWhenInsufficientStock() {
        NurseSupplyRequest req = new NurseSupplyRequest();
        req.setId(1L);
        req.setItemId(10L);
        req.setRequestedQuantity(50);

        InventoryItem item = new InventoryItem();
        item.setId(10L);
        item.setStock(30); // Less than 50

        InventoryItemStockBatch batch = new InventoryItemStockBatch();
        batch.setQuantity(30);

        when(requestRepository.findById(1L)).thenReturn(Optional.of(req));
        when(inventoryItemRepository.findById(10L)).thenReturn(Optional.of(item));
        when(inventoryItemStockBatchRepository.findByInventoryItemId(10L)).thenReturn(Collections.singletonList(batch));

        RuntimeException exception = assertThrows(RuntimeException.class, () -> {
            service.approveRequest(1L, 50, "admin_user");
        });
        assertTrue(exception.getMessage().contains("Insufficient stock in inventory"));
    }

    @Test
    void testApproveRequestSuccessUpdatesStatusAndNurseInventory() {
        NurseSupplyRequest req = new NurseSupplyRequest();
        req.setId(1L);
        req.setItemId(10L);
        req.setItemName("Syringes");
        req.setRequestedQuantity(50);
        req.setWardCode("OPD");

        InventoryItem item = new InventoryItem();
        item.setId(10L);
        item.setName("Syringes");
        item.setStock(100);

        InventoryItemStockBatch batch = new InventoryItemStockBatch();
        batch.setQuantity(100);

        when(requestRepository.findById(1L)).thenReturn(Optional.of(req));
        when(inventoryItemRepository.findById(10L)).thenReturn(Optional.of(item));
        when(inventoryItemStockBatchRepository.findByInventoryItemId(10L)).thenReturn(Collections.singletonList(batch));
        when(requestRepository.save(any(NurseSupplyRequest.class))).thenReturn(req);
        when(inventoryRepository.findAll()).thenReturn(new ArrayList<>());

        NurseSupplyRequestDto result = service.approveRequest(1L, 50, "admin_user");

        assertNotNull(result);
        assertEquals("APPROVED", req.getStatus());
        assertEquals(50, item.getStock()); // 100 - 50 = 50
        verify(inventoryRepository, times(1)).save(any());
        verify(stockMovementRepository, times(1)).save(any());
    }
}
