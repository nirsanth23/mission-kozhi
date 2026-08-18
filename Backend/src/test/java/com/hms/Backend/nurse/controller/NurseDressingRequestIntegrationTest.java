package com.hms.Backend.nurse.controller;

import com.hms.Backend.doctor.model.DressingRequest;
import com.hms.Backend.doctor.repository.DressingRequestRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.service.NurseContextService;
import com.hms.Backend.nurse.service.NurseDressingRequestService;
import com.hms.Backend.nurse.util.HospitalClockProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class NurseDressingRequestIntegrationTest {

    @Mock
    private DressingRequestRepository dressingRequestRepository;

    @Mock
    private NurseContextService nurseContextService;

    @Mock
    private HospitalClockProvider clockProvider;

    @InjectMocks
    private NurseDressingRequestService dressingRequestService;

    private NurseDressingRequestController dressingRequestController;

    private DressingRequest pendingRequest;
    private DressingRequest acceptedRequest;
    private NurseContextDto validContext;

    @BeforeEach
    void setUp() {
        dressingRequestController = new NurseDressingRequestController(dressingRequestRepository, nurseContextService, dressingRequestService);

        pendingRequest = new DressingRequest();
        pendingRequest.setId(1L);
        pendingRequest.setDressingRoomId(101L);
        pendingRequest.setDressingRoomName("Dressing Room 101");
        pendingRequest.setStatus("Pending");

        acceptedRequest = new DressingRequest();
        acceptedRequest.setId(2L);
        acceptedRequest.setDressingRoomId(101L);
        acceptedRequest.setDressingRoomName("Dressing Room 101");
        acceptedRequest.setStatus("Accepted");

        validContext = new NurseContextDto();
        validContext.setAssignmentType("DRESSING_NURSE");
        validContext.setAssignedWardId(101L);
        
        lenient().when(clockProvider.getClock()).thenReturn(Clock.fixed(Instant.now(), ZoneId.systemDefault()));
    }

    private void mockNurseContext(NurseContextDto context) {
        doNothing().when(nurseContextService).requireActiveDuty(anyString());
        when(nurseContextService.getContextForNurse(anyString())).thenReturn(context);
    }

    @Test
    void testAcceptPendingRequest_Success() {
        mockNurseContext(validContext);
        when(dressingRequestRepository.findByIdWithLock(1L)).thenReturn(Optional.of(pendingRequest));
        when(dressingRequestRepository.save(any(DressingRequest.class))).thenAnswer(i -> i.getArguments()[0]);

        DressingRequest updated = dressingRequestService.acceptRequest(1L, "nurse1");

        assertEquals("Accepted", updated.getStatus());
        assertEquals("nurse1", updated.getAcceptedById());
        assertNotNull(updated.getAcceptedAt());
    }

    @Test
    void testCompleteAcceptedRequest_Success() {
        mockNurseContext(validContext);
        when(dressingRequestRepository.findByIdWithLock(2L)).thenReturn(Optional.of(acceptedRequest));
        when(dressingRequestRepository.save(any(DressingRequest.class))).thenAnswer(i -> i.getArguments()[0]);

        DressingRequest updated = dressingRequestService.completeRequest(2L, "nurse1");

        assertEquals("Completed", updated.getStatus());
        assertEquals("nurse1", updated.getCompletedById());
        assertNotNull(updated.getCompletedAt());
    }

    @Test
    void testAcceptCompletedRequest_Rejected() {
        mockNurseContext(validContext);
        DressingRequest completed = new DressingRequest();
        completed.setStatus("Completed");
        completed.setDressingRoomId(101L);
        when(dressingRequestRepository.findByIdWithLock(3L)).thenReturn(Optional.of(completed));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            dressingRequestService.acceptRequest(3L, "nurse1");
        });
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void testWrongRoom_Rejected() {
        NurseContextDto wrongRoomContext = new NurseContextDto();
        wrongRoomContext.setAssignmentType("DRESSING_NURSE");
        wrongRoomContext.setAssignedWardId(999L); // Wrong room
        mockNurseContext(wrongRoomContext);

        when(dressingRequestRepository.findByIdWithLock(1L)).thenReturn(Optional.of(pendingRequest));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            dressingRequestService.acceptRequest(1L, "nurse1");
        });
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        assertTrue(ex.getReason().contains("ROOM_MISMATCH"));
    }

    @Test
    void testNonDressingNurse_Rejected() {
        NurseContextDto nonDressingContext = new NurseContextDto();
        nonDressingContext.setAssignmentType("STAFF_NURSE"); // Wrong role
        nonDressingContext.setAssignedWardId(101L);
        mockNurseContext(nonDressingContext);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            dressingRequestService.acceptRequest(1L, "nurse1");
        });
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }
}
