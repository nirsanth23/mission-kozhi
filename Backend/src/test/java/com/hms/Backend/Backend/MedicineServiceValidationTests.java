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

import com.hms.Backend.pharmacist.service.MedicineService;
import com.hms.Backend.pharmacist.dto.MedicineDto;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class MedicineServiceValidationTests {

    @InjectMocks
    private MedicineService medicineService;

    @Mock
    private MedicineRepository medicineRepository;

    @Mock
    private MedicineStockRepository medicineStockRepository;

    @Test
    void testCreateMedicineDuplicateNameThrowsConflictException() {
        MedicineDto payload = new MedicineDto();
        payload.setName("Paracetamol");

        Medicine existingMed = new Medicine();
        existingMed.setName("Paracetamol");

        when(medicineRepository.findByNameIgnoreCase("Paracetamol"))
                .thenReturn(Optional.of(existingMed));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            medicineService.createMedicine(payload);
        });

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        assertEquals("Medicine with this name already exists. Please add a new stock batch instead.", exception.getReason());
        verify(medicineRepository, never()).save(any(Medicine.class));
    }

    @Test
    void testUpdateStockBatchMismatchThrowsBadRequestException() {
        Long medicineId = 1L;
        Long stockId = 2L;

        Medicine medicine = new Medicine();
        medicine.setId(medicineId);

        Medicine otherMedicine = new Medicine();
        otherMedicine.setId(3L); // mismatched medicine ID

        MedicineStock batch = new MedicineStock();
        batch.setId(stockId);
        batch.setMedicine(otherMedicine);

        when(medicineRepository.findById(medicineId)).thenReturn(Optional.of(medicine));
        when(medicineStockRepository.findById(stockId)).thenReturn(Optional.of(batch));

        Map<String, Object> payload = new HashMap<>();
        payload.put("quantity", 50);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            medicineService.updateStock(medicineId, stockId, payload);
        });

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("Stock batch does not belong to this medicine", exception.getReason());
        verify(medicineStockRepository, never()).save(any(MedicineStock.class));
    }

    @Test
    void testCreateMedicineContractPriceExceedsSellingPriceThrowsBadRequest() {
        MedicineDto payload = new MedicineDto();
        payload.setName("Amoxicillin");
        payload.setPrice(new java.math.BigDecimal("10.00"));
        payload.setContractPrice(new java.math.BigDecimal("15.00"));

        when(medicineRepository.findByNameIgnoreCase("Amoxicillin"))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            medicineService.createMedicine(payload);
        });

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("Contract price cannot exceed the selling price.", exception.getReason());
        verify(medicineRepository, never()).save(any(Medicine.class));
    }

    @Test
    void testUpdateMedicineContractPriceExceedsSellingPriceThrowsBadRequest() {
        Long medicineId = 10L;
        Medicine existingMed = new Medicine();
        existingMed.setId(medicineId);
        existingMed.setName("Amoxicillin");
        existingMed.setPrice(new java.math.BigDecimal("20.00"));
        existingMed.setContractPrice(new java.math.BigDecimal("15.00"));

        MedicineDto updatePayload = new MedicineDto();
        updatePayload.setPrice(new java.math.BigDecimal("20.00"));
        updatePayload.setContractPrice(new java.math.BigDecimal("25.00"));

        when(medicineRepository.findById(medicineId)).thenReturn(Optional.of(existingMed));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            medicineService.updateMedicine(medicineId, updatePayload);
        });

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("Contract price cannot exceed the selling price.", exception.getReason());
        verify(medicineRepository, never()).save(any(Medicine.class));
    }
}
