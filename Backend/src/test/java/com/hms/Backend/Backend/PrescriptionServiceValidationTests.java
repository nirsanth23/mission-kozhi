package com.hms.Backend.Backend;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.fasterxml.jackson.databind.node.TextNode;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.hms.Backend.pharmacist.service.PrescriptionService;
import com.hms.Backend.pharmacist.model.Prescription;
import com.hms.Backend.pharmacist.repository.PrescriptionRepository;

import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class PrescriptionServiceValidationTests {

    @InjectMocks
    private PrescriptionService prescriptionService;

    @Mock
    private PrescriptionRepository prescriptionRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void testUpdatePrescriptionStatusNullPayloadThrowsBadRequest() {
        Long id = 1L;
        Prescription prescription = new Prescription();
        prescription.setId(id);
        prescription.setStatus("PENDING");

        when(prescriptionRepository.findById(id)).thenReturn(Optional.of(prescription));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            prescriptionService.updatePrescriptionStatus(id, null);
        });

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("Status payload is required", exception.getReason());
    }

    @Test
    void testUpdatePrescriptionStatusEmptyTextNodeThrowsBadRequest() {
        Long id = 1L;
        Prescription prescription = new Prescription();
        prescription.setId(id);
        prescription.setStatus("PENDING");

        when(prescriptionRepository.findById(id)).thenReturn(Optional.of(prescription));

        JsonNode payload = new TextNode("   ");

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            prescriptionService.updatePrescriptionStatus(id, payload);
        });

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("Status cannot be empty", exception.getReason());
    }

    @Test
    void testUpdatePrescriptionStatusEmptyObjectStatusThrowsBadRequest() {
        Long id = 1L;
        Prescription prescription = new Prescription();
        prescription.setId(id);
        prescription.setStatus("PENDING");

        when(prescriptionRepository.findById(id)).thenReturn(Optional.of(prescription));

        ObjectNode payload = objectMapper.createObjectNode();
        payload.put("status", "");

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            prescriptionService.updatePrescriptionStatus(id, payload);
        });

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("Status cannot be empty", exception.getReason());
    }

    @Test
    void testUpdatePrescriptionStatusInvalidBilledAmountThrowsBadRequest() {
        Long id = 1L;
        Prescription prescription = new Prescription();
        prescription.setId(id);
        prescription.setStatus("PENDING");

        when(prescriptionRepository.findById(id)).thenReturn(Optional.of(prescription));

        ObjectNode payload = objectMapper.createObjectNode();
        payload.put("status", "DISPENSED");
        payload.put("billedAmount", "invalid-number");

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            prescriptionService.updatePrescriptionStatus(id, payload);
        });

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("Invalid billedAmount value", exception.getReason());
    }
}
