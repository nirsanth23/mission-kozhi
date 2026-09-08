package com.hms.Backend.Backend;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.hms.Backend.admin.model.AdminInventoryMedicine;
import com.hms.Backend.admin.model.AdminInventoryMedicineStock;
import com.hms.Backend.admin.repository.AdminInventoryMedicineRepository;
import com.hms.Backend.admin.repository.AdminInventoryMedicineStockRepository;
import com.hms.Backend.admin.repository.StockMovementRepository;
import com.hms.Backend.admin.service.AdminInventoryMedicineService;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class AdminInventoryMedicineServiceTests {

    @InjectMocks
    private AdminInventoryMedicineService service;

    @Mock
    private AdminInventoryMedicineRepository adminMedRepository;

    @Mock
    private AdminInventoryMedicineStockRepository adminStockRepository;

    @Mock
    private StockMovementRepository stockMovementRepository;

    @Mock
    private MedicineRepository pharmacyMedicineRepository;

    @Mock
    private MedicineStockRepository pharmacyStockRepository;

    @Test
    void testCreateMedicineAutoGeneratesSkuAndBatch() {
        AdminInventoryMedicine med = new AdminInventoryMedicine();
        med.setName("Aspirin");
        med.setSupplier("Apex Pharma");
        med.setStock(100);
        med.setSupplier("Test Supplier");

        AdminInventoryMedicine savedMed = new AdminInventoryMedicine();
        savedMed.setId(1L);
        savedMed.setName("Aspirin");
        savedMed.setSupplier("Apex Pharma");
        savedMed.setSku("SKU-MED-1");
        savedMed.setStock(100);

        when(adminMedRepository.findAll()).thenReturn(new ArrayList<>());
        when(adminMedRepository.save(any(AdminInventoryMedicine.class))).thenReturn(savedMed);

        AdminInventoryMedicine result = service.createMedicine(med);

        assertNotNull(result);
        assertEquals("SKU-MED-1", result.getSku());
        verify(adminStockRepository, times(1)).save(any(AdminInventoryMedicineStock.class));
    }

    @Test
    void testTransferStockToPharmacyValidatesQuantity() {
        AdminInventoryMedicine adminMed = new AdminInventoryMedicine();
        adminMed.setId(1L);
        when(adminMedRepository.findById(1L)).thenReturn(Optional.of(adminMed));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            service.transferStockToPharmacy(1L, -10);
        });
        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("Invalid transfer quantity", exception.getReason());
    }

    @Test
    void testTransferStockToPharmacyInsufficientStockThrows() {
        AdminInventoryMedicine adminMed = new AdminInventoryMedicine();
        adminMed.setId(1L);
        adminMed.setStock(50);

        when(adminMedRepository.findById(1L)).thenReturn(Optional.of(adminMed));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            service.transferStockToPharmacy(1L, 100);
        });
        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("Insufficient admin stock", exception.getReason());
    }

    @Test
    void testTransferStockToPharmacyFIFOStockDeduction() {
        AdminInventoryMedicine adminMed = new AdminInventoryMedicine();
        adminMed.setId(1L);
        adminMed.setSku("SKU-MED-1");
        adminMed.setStock(80);

        AdminInventoryMedicineStock batch1 = new AdminInventoryMedicineStock();
        batch1.setId(10L);
        batch1.setBatchId("B1");
        batch1.setQuantity(30);
        batch1.setDeleted(false);

        AdminInventoryMedicineStock batch2 = new AdminInventoryMedicineStock();
        batch2.setId(11L);
        batch2.setBatchId("B2");
        batch2.setQuantity(50);
        batch2.setDeleted(false);

        adminMed.setStockBatches(List.of(batch1, batch2));

        when(adminMedRepository.findById(1L)).thenReturn(Optional.of(adminMed));
        when(pharmacyMedicineRepository.findBySku("SKU-MED-1")).thenReturn(Optional.empty());
        when(pharmacyMedicineRepository.save(any(Medicine.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // Transfer 40 units (should consume 30 from B1, 10 from B2)
        service.transferStockToPharmacy(1L, 40);

        assertEquals(0, batch1.getQuantity());
        assertEquals(40, batch2.getQuantity());
        verify(adminStockRepository, times(2)).save(any(AdminInventoryMedicineStock.class));
    }
}
