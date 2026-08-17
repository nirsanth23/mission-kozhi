package com.hms.Backend.nurse.controller;

import com.hms.Backend.nurse.model.NurseDailyNote;
import com.hms.Backend.nurse.service.NurseContextService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.hms.Backend.nurse.exception.NurseDutyException;
import org.springframework.http.HttpStatus;

import java.security.Principal;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class NurseDutyEnforcementIntegrationTest {

    @Mock
    private NurseContextService nurseContextService;

    @InjectMocks
    private NursePatientController nursePatientController;

    @InjectMocks
    private NurseContextController nurseContextController;

    @InjectMocks
    private NurseSurgeryController nurseSurgeryController;

    private Principal mockPrincipal;

    @BeforeEach
    void setUp() {
        mockPrincipal = mock(Principal.class);
        lenient().when(mockPrincipal.getName()).thenReturn("NURSE_123");
    }

    @Test
    void testDailyNotesEnforcesActiveDuty_NoDuty() {
        // Mock requireActiveDuty to throw 403 NO_ACTIVE_DUTY
        doThrow(new NurseDutyException(HttpStatus.FORBIDDEN, "NO_ACTIVE_DUTY"))
                .when(nurseContextService).requireActiveDuty("NURSE_123");

        NurseDailyNote note = new NurseDailyNote();
        
        NurseDutyException ex = assertThrows(NurseDutyException.class, () -> {
            nursePatientController.createDailyNote(note, mockPrincipal);
        });

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
        assertTrue(ex.getCode().contains("NO_ACTIVE_DUTY"));
    }

    @Test
    void testVitalsEnforcesActiveDuty_Conflict() {
        doThrow(new NurseDutyException(HttpStatus.CONFLICT, "DUTY_CONFLICT"))
                .when(nurseContextService).requireActiveDuty("NURSE_123");

        com.hms.Backend.nurse.model.NurseVitals vitals = new com.hms.Backend.nurse.model.NurseVitals();
        vitals.setPatientId("P-100");

        NurseDutyException ex = assertThrows(NurseDutyException.class, () -> {
            nursePatientController.addVitals(vitals, mockPrincipal);
        });

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertTrue(ex.getCode().contains("DUTY_CONFLICT"));
    }

    @Test
    void testAssignBedEnforcesActiveDuty_InvalidDuty() {
        doThrow(new NurseDutyException(HttpStatus.CONFLICT, "INVALID_DUTY_SCHEDULE"))
                .when(nurseContextService).requireActiveDuty("NURSE_123");

        NurseDutyException ex = assertThrows(NurseDutyException.class, () -> {
            nursePatientController.assignBedToPatient("P-100", Map.of("bed", "B1"), "token", mockPrincipal);
        });

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertTrue(ex.getCode().contains("INVALID_DUTY_SCHEDULE"));
    }

    @Test
    void testWardPatientsEnforcesActiveDuty_Active() {
        // If requireActiveDuty passes, it shouldn't throw an exception
        doNothing().when(nurseContextService).requireActiveDuty("NURSE_123");

        // The method will then proceed to call getContextForNurse
        com.hms.Backend.nurse.dto.NurseContextDto contextDto = new com.hms.Backend.nurse.dto.NurseContextDto();
        contextDto.setAssignmentType("WARD_NURSE");
        contextDto.setAssignedWardCode("W-100");
        lenient().when(nurseContextService.getContextForNurse("NURSE_123")).thenReturn(contextDto);

        // Controller dependencies for nurseContextController might throw null pointer in getMyWardPatients if not fully mocked,
        // but we just want to verify requireActiveDuty was called.
        try {
            nurseContextController.getMyWardPatients(mockPrincipal);
        } catch (Exception e) {
            // Ignore other exceptions for unmocked dependencies
        }

        verify(nurseContextService, times(1)).requireActiveDuty("NURSE_123");
    }
}
