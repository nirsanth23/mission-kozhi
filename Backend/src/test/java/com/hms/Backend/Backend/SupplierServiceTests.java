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
        when(supplierRepository.findById(1L)).thenReturn(java.util.Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            service.deleteSupplier(1L);
        });

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        assertEquals("Supplier not found", exception.getReason());
        verify(supplierRepository, never()).deleteById(any());
        verify(supplierRepository, never()).save(any());
    }

    @Test
    void testDeleteSupplierSoftDeletesSuccessfully() {
        Supplier supplier = new Supplier();
        supplier.setId(1L);
        supplier.setName("PharmaCorp");
        supplier.setDeleted(false);

        when(supplierRepository.findById(1L)).thenReturn(java.util.Optional.of(supplier));

        service.deleteSupplier(1L, "Contract ended");

        assertTrue(supplier.getDeleted());
        verify(supplierRepository, times(1)).save(supplier);
        verify(supplierRepository, never()).deleteById(any());
    }

    @Test
    void testGetAllSuppliersFiltersOutSoftDeleted() {
        Supplier active = new Supplier();
        active.setId(1L);
        active.setName("Active Supplier");
        active.setDeleted(false);

        Supplier deleted = new Supplier();
        deleted.setId(2L);
        deleted.setName("Deleted Supplier");
        deleted.setDeleted(true);

        when(supplierRepository.findAll()).thenReturn(java.util.List.of(active, deleted));

        java.util.List<Supplier> result = service.getAllSuppliers();

        assertEquals(1, result.size());
        assertEquals("Active Supplier", result.get(0).getName());
    }

    @Test
    void testGetActiveSuppliersFiltersOutInactiveAndSoftDeleted() {
        Supplier active = new Supplier();
        active.setId(1L);
        active.setName("Active Supplier");
        active.setStatus("active");
        active.setDeleted(false);

        Supplier inactive = new Supplier();
        inactive.setId(2L);
        inactive.setName("Inactive Supplier");
        inactive.setStatus("inactive");
        inactive.setDeleted(false);

        Supplier deletedActive = new Supplier();
        deletedActive.setId(3L);
        deletedActive.setName("Deleted Active Supplier");
        deletedActive.setStatus("active");
        deletedActive.setDeleted(true);

        when(supplierRepository.findAll()).thenReturn(java.util.List.of(active, inactive, deletedActive));

        java.util.List<Supplier> result = service.getActiveSuppliers();

        assertEquals(1, result.size());
        assertEquals("Active Supplier", result.get(0).getName());
    }

    @Test
    void testGetSupplierByIdThrowsNotFoundIfSoftDeleted() {
        Supplier deleted = new Supplier();
        deleted.setId(1L);
        deleted.setName("Deleted Supplier");
        deleted.setDeleted(true);

        when(supplierRepository.findById(1L)).thenReturn(java.util.Optional.of(deleted));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            service.getSupplierById(1L);
        });

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        assertEquals("Supplier not found", exception.getReason());
    }
}
