package com.hms.Backend.Backend;

import com.hms.Backend.admin.model.BloodRequest;
import com.hms.Backend.admin.repository.BloodRequestRepository;
import com.hms.Backend.admin.service.BloodRequestService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BloodRequestServiceTests {

    @InjectMocks
    private BloodRequestService service;

    @Mock private BloodRequestRepository repository;

    // ─── createRequest ────────────────────────────────────────────────────────

    @Test
    void testCreateRequest_WithRequestId_UsesProvidedId() {
        BloodRequest payload = new BloodRequest();
        payload.setRequestId("TRX-12345");
        payload.setPatientName("Ali Hassan");
        payload.setPatientId("PAT-001");
        payload.setBloodGroup("A+");
        payload.setQuantity(2);
        payload.setUrgency("Critical");
        payload.setStatus("Pending");

        when(repository.save(any(BloodRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        BloodRequest result = service.createRequest(payload);

        assertEquals("TRX-12345", result.getRequestId());
        assertEquals("Ali Hassan", result.getPatientName());
        assertEquals("A+", result.getBloodGroup());
        assertEquals(2, result.getQuantity());
        assertEquals("Critical", result.getUrgency());
        assertEquals("Pending", result.getStatus());
        verify(repository, times(1)).save(any(BloodRequest.class));
    }

    @Test
    void testCreateRequest_NullRequestId_AutoGeneratesTRXCode() {
        BloodRequest payload = new BloodRequest();
        payload.setRequestId(null);  // should auto-generate
        payload.setPatientName("Sara Perera");
        payload.setBloodGroup("O-");

        when(repository.save(any(BloodRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        BloodRequest result = service.createRequest(payload);

        assertNotNull(result.getRequestId());
        assertTrue(result.getRequestId().startsWith("TRX-"), "ID should start with TRX-");
    }

    @Test
    void testCreateRequest_BlankRequestId_AutoGenerates() {
        BloodRequest payload = new BloodRequest();
        payload.setRequestId("   "); // blank → should auto-generate
        payload.setBloodGroup("B+");

        when(repository.save(any(BloodRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        BloodRequest result = service.createRequest(payload);

        assertNotNull(result.getRequestId());
        assertTrue(result.getRequestId().startsWith("TRX-"));
    }

    @Test
    void testCreateRequest_NullQuantity_DefaultsToOne() {
        BloodRequest payload = new BloodRequest();
        payload.setRequestId("TRX-99999");
        payload.setBloodGroup("AB+");
        payload.setQuantity(null); // should default to 1

        when(repository.save(any(BloodRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        BloodRequest result = service.createRequest(payload);
        assertEquals(1, result.getQuantity());
    }

    @Test
    void testCreateRequest_NullUrgency_DefaultsToUrgent() {
        BloodRequest payload = new BloodRequest();
        payload.setRequestId("TRX-88888");
        payload.setBloodGroup("O+");
        payload.setUrgency(null); // should default to "Urgent"

        when(repository.save(any(BloodRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        BloodRequest result = service.createRequest(payload);
        assertEquals("Urgent", result.getUrgency());
    }

    @Test
    void testCreateRequest_NullStatus_DefaultsToPending() {
        BloodRequest payload = new BloodRequest();
        payload.setRequestId("TRX-77777");
        payload.setBloodGroup("B-");
        payload.setStatus(null); // should default to "Pending"

        when(repository.save(any(BloodRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        BloodRequest result = service.createRequest(payload);
        assertEquals("Pending", result.getStatus());
    }

    // ─── updateRequestStatus ──────────────────────────────────────────────────

    @Test
    void testUpdateRequestStatus_Approved_UpdatesStatus() {
        BloodRequest request = new BloodRequest();
        request.setId(1L);
        request.setStatus("Pending");

        when(repository.findById(1L)).thenReturn(Optional.of(request));
        when(repository.save(any(BloodRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        BloodRequest result = service.updateRequestStatus(1L, "Approved", null);

        assertEquals("Approved", result.getStatus());
        assertNull(result.getRejectionReason());
        verify(repository, times(1)).save(any(BloodRequest.class));
    }

    @Test
    void testUpdateRequestStatus_Rejected_SetsRejectionReason() {
        BloodRequest request = new BloodRequest();
        request.setId(2L);
        request.setStatus("Pending");

        when(repository.findById(2L)).thenReturn(Optional.of(request));
        when(repository.save(any(BloodRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        BloodRequest result = service.updateRequestStatus(2L, "Rejected", "Insufficient stock");

        assertEquals("Rejected", result.getStatus());
        assertEquals("Insufficient stock", result.getRejectionReason());
    }

    @Test
    void testUpdateRequestStatus_NotFound_Throws404() {
        when(repository.findById(999L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.updateRequestStatus(999L, "Approved", null));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
        assertEquals("Blood request not found", ex.getReason());
    }

    // ─── deleteRequest ────────────────────────────────────────────────────────

    @Test
    void testDeleteRequest_Exists_DeletesSuccessfully() {
        BloodRequest request = new BloodRequest();
        request.setId(3L);

        when(repository.findById(3L)).thenReturn(Optional.of(request));
        doNothing().when(repository).delete(request);

        assertDoesNotThrow(() -> service.deleteRequest(3L));
        verify(repository, times(1)).delete(request);
    }

    @Test
    void testDeleteRequest_NotFound_Throws404() {
        when(repository.findById(404L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.deleteRequest(404L));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
        assertEquals("Blood request not found", ex.getReason());
    }
}
