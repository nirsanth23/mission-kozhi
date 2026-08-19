package com.hms.Backend.nurse;

import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.dto.NursePatientResponseDto;
import com.hms.Backend.nurse.service.NurseContextService;
import com.hms.Backend.nurse.service.NursePatientService;
import com.hms.Backend.util.AppConstants;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

public class NursePatientServiceScopeTest {

    @Mock
    private NurseContextService nurseContextService;

    private NursePatientService nursePatientService;

    @BeforeEach
    public void setUp() {
        MockitoAnnotations.openMocks(this);
        nursePatientService = spy(new NursePatientService());
        
        try {
            java.lang.reflect.Field field = NursePatientService.class.getDeclaredField("nurseContextService");
            field.setAccessible(true);
            field.set(nursePatientService, nurseContextService);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void mockNurseContext(String nurseId, String assignmentType) {
        NurseContextDto context = new NurseContextDto();
        context.setNurseId(nurseId);
        context.setAssignmentType(assignmentType);
        when(nurseContextService.getContextForNurse(nurseId)).thenReturn(context);
    }

    private void mockPatientsList(String nurseId, String... patientIds) {
        List<NursePatientResponseDto> patients = Arrays.stream(patientIds).map(id -> {
            NursePatientResponseDto dto = new NursePatientResponseDto();
            dto.setPatientId(id);
            return dto;
        }).toList();
        
        doReturn(patients).when(nursePatientService).getPatientsForNurse(nurseId);
    }

    // --- STAFF NURSE TESTS ---
    @Test
    public void testStaffNurse_CanReadAndWriteOwnPatient() {
        String nurseId = "N001";
        mockNurseContext(nurseId, "STAFF_NURSE");
        mockPatientsList(nurseId, "P_WARD_1");

        assertTrue(nursePatientService.canViewPatient(nurseId, "P_WARD_1"), "Staff Nurse should read own ward patient");
        assertTrue(nursePatientService.canModifyPatient(nurseId, "P_WARD_1"), "Staff Nurse should write own ward patient");
    }

    @Test
    public void testStaffNurse_CannotReadOrWriteAnotherWardPatient() {
        String nurseId = "N001";
        mockNurseContext(nurseId, "STAFF_NURSE");
        mockPatientsList(nurseId, "P_WARD_1"); // Patient P_WARD_2 is NOT in this nurse's scope

        assertFalse(nursePatientService.canViewPatient(nurseId, "P_WARD_2"), "Staff Nurse must NOT read another ward patient");
        assertFalse(nursePatientService.canModifyPatient(nurseId, "P_WARD_2"), "Staff Nurse must NOT write another ward patient");
    }

    @Test
    public void testStaffNurse_CannotReadOrWriteICUPatient() {
        String nurseId = "N001";
        mockNurseContext(nurseId, "STAFF_NURSE");
        mockPatientsList(nurseId, "P_WARD_1");

        assertFalse(nursePatientService.canViewPatient(nurseId, "P_ICU_1"), "Staff Nurse must NOT read ICU patient");
        assertFalse(nursePatientService.canModifyPatient(nurseId, "P_ICU_1"), "Staff Nurse must NOT write ICU patient");
    }

    @Test
    public void testStaffNurse_CanReadAndWriteOwnAwaitingBedPatient() {
        String nurseId = "N001";
        mockNurseContext(nurseId, "STAFF_NURSE");
        // Awaiting bed patients belonging to the ward are returned by getPatientsForNurse
        mockPatientsList(nurseId, "P_WARD_AWAITING");

        assertTrue(nursePatientService.canViewPatient(nurseId, "P_WARD_AWAITING"), "Staff Nurse should read own awaiting bed patient");
        assertTrue(nursePatientService.canModifyPatient(nurseId, "P_WARD_AWAITING"), "Staff Nurse should write own awaiting bed patient");
    }

    // --- ICU NURSE TESTS ---
    @Test
    public void testIcuNurse_CanReadAndWriteOwnPatient() {
        String nurseId = "ICU001";
        mockNurseContext(nurseId, "ICU_NURSE");
        mockPatientsList(nurseId, "P_ICU_1");

        assertTrue(nursePatientService.canViewPatient(nurseId, "P_ICU_1"), "ICU Nurse should read own ICU patient");
        assertTrue(nursePatientService.canModifyPatient(nurseId, "P_ICU_1"), "ICU Nurse should write own ICU patient");
    }

    @Test
    public void testIcuNurse_CannotReadOrWriteNormalWardPatient() {
        String nurseId = "ICU001";
        mockNurseContext(nurseId, "ICU_NURSE");
        mockPatientsList(nurseId, "P_ICU_1");

        assertFalse(nursePatientService.canViewPatient(nurseId, "P_WARD_1"), "ICU Nurse must NOT read normal Ward patient");
        assertFalse(nursePatientService.canModifyPatient(nurseId, "P_WARD_1"), "ICU Nurse must NOT write normal Ward patient");
    }

    @Test
    public void testIcuNurse_CannotReadOrWriteAnotherIcuPatient() {
        String nurseId = "ICU001";
        mockNurseContext(nurseId, "ICU_NURSE");
        mockPatientsList(nurseId, "P_ICU_1"); // P_ICU_2 belongs to ICU-B

        assertFalse(nursePatientService.canViewPatient(nurseId, "P_ICU_2"), "ICU Nurse must NOT read another ICU's patient");
        assertFalse(nursePatientService.canModifyPatient(nurseId, "P_ICU_2"), "ICU Nurse must NOT write another ICU's patient");
    }

    @Test
    public void testIcuNurse_CanReadAndWriteOwnAwaitingBedPatient() {
        String nurseId = "ICU001";
        mockNurseContext(nurseId, "ICU_NURSE");
        mockPatientsList(nurseId, "P_ICU_AWAITING");

        assertTrue(nursePatientService.canViewPatient(nurseId, "P_ICU_AWAITING"), "ICU Nurse should read own awaiting bed patient");
        assertTrue(nursePatientService.canModifyPatient(nurseId, "P_ICU_AWAITING"), "ICU Nurse should write own awaiting bed patient");
    }

    // --- HEAD NURSE TESTS ---
    @Test
    public void testHeadNurse_HasReadAccessButNoWriteAccess() {
        String nurseId = "HN001";
        mockNurseContext(nurseId, "HEAD_NURSE");
        // Head Nurse gets global read via role fallback, write is explicitly denied
        mockPatientsList(nurseId);

        assertTrue(nursePatientService.canViewPatient(nurseId, "P_ANY"), "Head Nurse should retain supervisory read access");
        assertFalse(nursePatientService.canModifyPatient(nurseId, "P_ANY"), "Head Nurse must NOT have bedside write access");
    }

    // --- ADMIN TESTS ---
    @Test
    public void testAdmin_HasReadAccessButNoWriteAccess() {
        String adminId = AppConstants.STAFF_TYPE_ADMIN;
        assertTrue(nursePatientService.canViewPatient(adminId, "P_ANY"), "Admin retains existing read access");
        assertFalse(nursePatientService.canModifyPatient(adminId, "P_ANY"), "Admin must NOT have bedside write access");
    }

    // --- SPECIALIZED ROLES TESTS ---
    @Test
    public void testSpecializedRoles_DressingNurse() {
        String nurseId = "DN001";
        mockNurseContext(nurseId, "DRESSING_NURSE");
        mockPatientsList(nurseId, "P_DRESSING_1");

        assertTrue(nursePatientService.canViewPatient(nurseId, "P_DRESSING_1"), "Dressing Nurse reads own scope");
        assertTrue(nursePatientService.canModifyPatient(nurseId, "P_DRESSING_1"), "Dressing Nurse writes own scope");
        
        assertFalse(nursePatientService.canViewPatient(nurseId, "P_OTHER"), "Dressing Nurse must NOT read outside scope");
        assertFalse(nursePatientService.canModifyPatient(nurseId, "P_OTHER"), "Dressing Nurse must NOT write outside scope");
    }
    
    @Test
    public void testSpecializedRoles_OtNurse() {
        String nurseId = "OT001";
        mockNurseContext(nurseId, "OT_NURSE");
        mockPatientsList(nurseId, "P_OT_1");

        assertTrue(nursePatientService.canViewPatient(nurseId, "P_OT_1"), "OT Nurse reads own scope");
        assertTrue(nursePatientService.canModifyPatient(nurseId, "P_OT_1"), "OT Nurse writes own scope");
        
        assertFalse(nursePatientService.canViewPatient(nurseId, "P_OTHER"), "OT Nurse must NOT read outside scope");
        assertFalse(nursePatientService.canModifyPatient(nurseId, "P_OTHER"), "OT Nurse must NOT write outside scope");
    }
    
    @Test
    public void testSpecializedRoles_OutpatientNurse() {
        String nurseId = "OPD001";
        mockNurseContext(nurseId, "OUTPATIENT_NURSE");
        mockPatientsList(nurseId, "P_OPD_1");

        assertTrue(nursePatientService.canViewPatient(nurseId, "P_OPD_1"), "Outpatient Nurse reads own scope");
        assertTrue(nursePatientService.canModifyPatient(nurseId, "P_OPD_1"), "Outpatient Nurse writes own scope");
        
        assertFalse(nursePatientService.canViewPatient(nurseId, "P_OTHER"), "Outpatient Nurse must NOT read outside scope");
        assertFalse(nursePatientService.canModifyPatient(nurseId, "P_OTHER"), "Outpatient Nurse must NOT write outside scope");
    }

    // --- IDENTITY / SECURITY TESTS ---
    @Test
    public void testFakeOrAlteredPatientIdRejected() {
        String nurseId = "N001";
        mockNurseContext(nurseId, "STAFF_NURSE");
        mockPatientsList(nurseId, "P001");
        
        assertFalse(nursePatientService.canModifyPatient(nurseId, "FAKE_ID"), "Fake patient ID must be rejected");
        assertFalse(nursePatientService.canModifyPatient(nurseId, null), "Null patient ID must be rejected");
    }
    
    @Test
    public void testPrincipalIdentityIsAuthoritative() {
        // The service layer only knows the ID passed to it. Controller layer tests ensure the ID passed to service comes from Principal.
        // We simulate passing an unauthenticated user or null.
        assertFalse(nursePatientService.canModifyPatient(null, "P001"), "Null authenticatedNurseId must be rejected");
        assertFalse(nursePatientService.canModifyPatient("", "P001"), "Empty authenticatedNurseId must be rejected");
    }
}

