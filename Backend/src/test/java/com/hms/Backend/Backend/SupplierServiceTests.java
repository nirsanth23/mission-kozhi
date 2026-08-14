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

import com.hms.Backend.pharmacist.model.Supplier;
import com.hms.Backend.pharmacist.repository.SupplierRepository;
import com.hms.Backend.pharmacist.service.SupplierService;

@ExtendWith(MockitoExtension.class)
class SupplierServiceTests {

    @InjectMocks
    private SupplierService service;

    @Mock
    private SupplierRepository supplierRepository;

    @Test
    void testCreateSupplierValidatesRequiredName() {
        Supplier supplier = new Supplier();
        supplier.setName(""); // Empty name

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            service.createSupplier(supplier);
        });

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("Supplier name is required", exception.getReason());
        verify(supplierRepository, never()).save(any());
    }

    @Test
    void testDeleteSupplierThrowsNotFoundWhenDoesNotExist() {
        when(supplierRepository.existsById(1L)).thenReturn(false);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            service.deleteSupplier(1L);
        });

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        assertEquals("Supplier not found", exception.getReason());
        verify(supplierRepository, never()).deleteById(any());
    }
}
