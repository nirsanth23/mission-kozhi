package com.hms.Backend.lab.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;
import com.hms.Backend.lab.dto.*;
import com.hms.Backend.lab.model.*;
import com.hms.Backend.lab.model.enums.ResultType;
import com.hms.Backend.lab.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class LabInventoryAndTemplateTest {

    @InjectMocks private LabInventoryService labInventoryService;
    @InjectMocks private LabResultTemplateService labResultTemplateService;

    @Mock private LabInventoryItemRepository labInventoryItemRepository;
    @Mock private LabInventoryTransactionRepository labInventoryTransactionRepository;
    @Mock private LabTestReagentConfigRepository labTestReagentConfigRepository;
    @Mock private LabInventoryAlertRepository labInventoryAlertRepository;
    @Mock private DoctorLabTestRepository doctorLabTestRepository;

    private void setupSecurityContext() {
        Authentication auth = mock(Authentication.class);
        when(auth.getName()).thenReturn("tech123");
        SecurityContext securityContext = mock(SecurityContext.class);
        when(securityContext.getAuthentication()).thenReturn(auth);
        SecurityContextHolder.setContext(securityContext);
    }

    @Test
    void testAddInventoryItem_MissingName_ThrowsException() {
        AddInventoryItemRequest request = new AddInventoryItemRequest();
        request.setItemName(""); // Blank item name

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            labInventoryService.addInventoryItem(request);
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Item name is required", ex.getReason());
    }

    @Test
    void testAddStock_ItemNotFound_ThrowsException() {
        AddStockRequest request = new AddStockRequest();
        request.setQuantity(BigDecimal.TEN);

        when(labInventoryItemRepository.findById(99L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            labInventoryService.addStock(99L, request);
        });

        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
        assertEquals("Item not found", ex.getReason());
    }

    @Test
    void testLabResultTemplateService_DefaultHematologyTemplate() {
        // Setup mock repo inside template service
        java.lang.reflect.Field repoField = getField(LabResultTemplateService.class, "testRepository");
        java.lang.reflect.Field mapperField = getField(LabResultTemplateService.class, "objectMapper");
        try {
            repoField.setAccessible(true);
            repoField.set(labResultTemplateService, doctorLabTestRepository);
            mapperField.setAccessible(true);
            mapperField.set(labResultTemplateService, new ObjectMapper());
        } catch (Exception e) {
            fail(e);
        }

        when(doctorLabTestRepository.findByTestCodeIgnoreCase("CBC001")).thenReturn(Optional.empty());

        LabResultTemplateDto result = labResultTemplateService.getTemplate(1L, "CBC001", "Complete Blood Count");

        assertNotNull(result);
        assertEquals("MULTIPLE_NUMERIC", result.getResultType());
        assertNotNull(result.getParameters());
        assertTrue(result.getParameters().size() > 0);
        assertEquals("WBC", result.getParameters().get(0).getName());
    }

    @Test
    void testLabResultTemplateService_CustomDbOverride() {
        java.lang.reflect.Field repoField = getField(LabResultTemplateService.class, "testRepository");
        java.lang.reflect.Field mapperField = getField(LabResultTemplateService.class, "objectMapper");
        try {
            repoField.setAccessible(true);
            repoField.set(labResultTemplateService, doctorLabTestRepository);
            mapperField.setAccessible(true);
            mapperField.set(labResultTemplateService, new ObjectMapper());
        } catch (Exception e) {
            fail(e);
        }

        DoctorLabTest dbTest = new DoctorLabTest();
        dbTest.setTestCode("CBC001");
        dbTest.setResultType(ResultType.NUMERIC);
        dbTest.setParameterSchema("[{\"name\":\"CustomHb\",\"unit\":\"g/dL\",\"refLow\":12.0,\"refHigh\":16.0}]");

        when(doctorLabTestRepository.findByTestCodeIgnoreCase("CBC001")).thenReturn(Optional.of(dbTest));

        LabResultTemplateDto result = labResultTemplateService.getTemplate(1L, "CBC001", "Complete Blood Count");

        assertNotNull(result);
        assertEquals("NUMERIC", result.getResultType());
        assertNotNull(result.getParameters());
        assertEquals(1, result.getParameters().size());
        assertEquals("CustomHb", result.getParameters().get(0).getName());
    }

    private java.lang.reflect.Field getField(Class<?> clazz, String fieldName) {
        try {
            return clazz.getDeclaredField(fieldName);
        } catch (NoSuchFieldException e) {
            throw new RuntimeException(e);
        }
    }
}
