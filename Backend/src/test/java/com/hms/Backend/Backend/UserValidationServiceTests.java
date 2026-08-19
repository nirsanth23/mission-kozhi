package com.hms.Backend.Backend;

import com.hms.Backend.admin.repository.*;
import com.hms.Backend.admin.service.UserValidationService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/**
 * Tests for UserValidationService — the gatekeeper that prevents duplicate
 * email / NIC / phone across all staff tables before any user is registered.
 */
@ExtendWith(MockitoExtension.class)
class UserValidationServiceTests {

    @InjectMocks
    private UserValidationService service;

    @Mock private DoctorRepository doctorRepository;
    @Mock private NurseRepository nurseRepository;
    @Mock private PharmacistRepository pharmacistRepository;
    @Mock private LabTechnicianRepository labTechnicianRepository;
    @Mock private ReceptionistRepository receptionistRepository;

    // ─── validateEmailNotTaken ────────────────────────────────────────────────

    @Test
    void testValidateEmail_NullEmail_Passes() {
        // Should not call any repository and not throw
        assertDoesNotThrow(() -> service.validateEmailNotTaken(null));
        verify(doctorRepository, never()).existsByEmail(any());
    }

    @Test
    void testValidateEmail_BlankEmail_Passes() {
        assertDoesNotThrow(() -> service.validateEmailNotTaken("   "));
        verify(doctorRepository, never()).existsByEmail(any());
    }

    @Test
    void testValidateEmail_UniqueEmail_Passes() {
        when(doctorRepository.existsByEmail("new@hms.com")).thenReturn(false);
        when(nurseRepository.existsByEmail("new@hms.com")).thenReturn(false);
        when(pharmacistRepository.existsByEmail("new@hms.com")).thenReturn(false);
        when(labTechnicianRepository.existsByEmail("new@hms.com")).thenReturn(false);
        when(receptionistRepository.existsByEmail("new@hms.com")).thenReturn(false);

        assertDoesNotThrow(() -> service.validateEmailNotTaken("new@hms.com"));
    }

    @Test
    void testValidateEmail_DuplicateInDoctorTable_Throws() {
        when(doctorRepository.existsByEmail("dup@hms.com")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.validateEmailNotTaken("dup@hms.com"));
        assertEquals("Email address is already in use by another user", ex.getMessage());
    }

    @Test
    void testValidateEmail_DuplicateInNurseTable_Throws() {
        when(doctorRepository.existsByEmail("dup@hms.com")).thenReturn(false);
        when(nurseRepository.existsByEmail("dup@hms.com")).thenReturn(true);

        assertThrows(IllegalArgumentException.class,
                () -> service.validateEmailNotTaken("dup@hms.com"));
    }

    @Test
    void testValidateEmail_DuplicateInPharmacistTable_Throws() {
        when(doctorRepository.existsByEmail("dup@hms.com")).thenReturn(false);
        when(nurseRepository.existsByEmail("dup@hms.com")).thenReturn(false);
        when(pharmacistRepository.existsByEmail("dup@hms.com")).thenReturn(true);

        assertThrows(IllegalArgumentException.class,
                () -> service.validateEmailNotTaken("dup@hms.com"));
    }

    @Test
    void testValidateEmail_DuplicateInLabTechTable_Throws() {
        when(doctorRepository.existsByEmail("dup@hms.com")).thenReturn(false);
        when(nurseRepository.existsByEmail("dup@hms.com")).thenReturn(false);
        when(pharmacistRepository.existsByEmail("dup@hms.com")).thenReturn(false);
        when(labTechnicianRepository.existsByEmail("dup@hms.com")).thenReturn(true);

        assertThrows(IllegalArgumentException.class,
                () -> service.validateEmailNotTaken("dup@hms.com"));
    }

    @Test
    void testValidateEmail_DuplicateInReceptionistTable_Throws() {
        when(doctorRepository.existsByEmail("dup@hms.com")).thenReturn(false);
        when(nurseRepository.existsByEmail("dup@hms.com")).thenReturn(false);
        when(pharmacistRepository.existsByEmail("dup@hms.com")).thenReturn(false);
        when(labTechnicianRepository.existsByEmail("dup@hms.com")).thenReturn(false);
        when(receptionistRepository.existsByEmail("dup@hms.com")).thenReturn(true);

        assertThrows(IllegalArgumentException.class,
                () -> service.validateEmailNotTaken("dup@hms.com"));
    }

    // ─── validateNicNotTaken ──────────────────────────────────────────────────

    @Test
    void testValidateNic_NullNic_Passes() {
        assertDoesNotThrow(() -> service.validateNicNotTaken(null));
        verify(doctorRepository, never()).existsByNic(any());
    }

    @Test
    void testValidateNic_BlankNic_Passes() {
        assertDoesNotThrow(() -> service.validateNicNotTaken(""));
    }

    @Test
    void testValidateNic_UniqueNic_Passes() {
        when(doctorRepository.existsByNic("200012345678V")).thenReturn(false);
        when(nurseRepository.existsByNic("200012345678V")).thenReturn(false);
        when(pharmacistRepository.existsByNic("200012345678V")).thenReturn(false);
        when(labTechnicianRepository.existsByNic("200012345678V")).thenReturn(false);
        when(receptionistRepository.existsByNic("200012345678V")).thenReturn(false);

        assertDoesNotThrow(() -> service.validateNicNotTaken("200012345678V"));
    }

    @Test
    void testValidateNic_DuplicateAcrossAnyTable_Throws() {
        when(doctorRepository.existsByNic("DUP-NIC")).thenReturn(false);
        when(nurseRepository.existsByNic("DUP-NIC")).thenReturn(false);
        when(pharmacistRepository.existsByNic("DUP-NIC")).thenReturn(false);
        when(labTechnicianRepository.existsByNic("DUP-NIC")).thenReturn(false);
        when(receptionistRepository.existsByNic("DUP-NIC")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.validateNicNotTaken("DUP-NIC"));
        assertEquals("NIC is already registered to another user", ex.getMessage());
    }

    // ─── validatePhoneNotTaken ────────────────────────────────────────────────

    @Test
    void testValidatePhone_NullPhone_Passes() {
        assertDoesNotThrow(() -> service.validatePhoneNotTaken(null));
        verify(doctorRepository, never()).existsByPhone(any());
    }

    @Test
    void testValidatePhone_BlankPhone_Passes() {
        assertDoesNotThrow(() -> service.validatePhoneNotTaken("  "));
    }

    @Test
    void testValidatePhone_UniquePhone_Passes() {
        when(doctorRepository.existsByPhone("0771234567")).thenReturn(false);
        when(nurseRepository.existsByPhone("0771234567")).thenReturn(false);
        when(pharmacistRepository.existsByPhone("0771234567")).thenReturn(false);
        when(labTechnicianRepository.existsByPhone("0771234567")).thenReturn(false);
        when(receptionistRepository.existsByPhone("0771234567")).thenReturn(false);

        assertDoesNotThrow(() -> service.validatePhoneNotTaken("0771234567"));
    }

    @Test
    void testValidatePhone_DuplicateInDoctorTable_Throws() {
        when(doctorRepository.existsByPhone("0771111111")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.validatePhoneNotTaken("0771111111"));
        assertEquals("Phone number is already registered to another user", ex.getMessage());
    }

    @Test
    void testValidatePhone_DuplicateInNurseTable_Throws() {
        when(doctorRepository.existsByPhone("0772222222")).thenReturn(false);
        when(nurseRepository.existsByPhone("0772222222")).thenReturn(true);

        assertThrows(IllegalArgumentException.class,
                () -> service.validatePhoneNotTaken("0772222222"));
    }

    // ─── validateLicenseNumber ──────────────────────────────────────────────

    @Test
    void testSanitizeLicenseNumber() {
        assertEquals("PH/4321", service.sanitizeLicenseNumber("  ph / 4321 "));
        assertEquals("SLMC/PH/4321", service.sanitizeLicenseNumber("slmc/ph/4321"));
        assertEquals("MD12345", service.sanitizeLicenseNumber("  md12345 "));
    }

    @Test
    void testValidateLicenseNumber_Doctor_ValidFormat_Passes() {
        when(doctorRepository.existsByLicenseNumber("MD/12345")).thenReturn(false);
        when(pharmacistRepository.existsByLicenseNumber("MD/12345")).thenReturn(false);

        assertDoesNotThrow(() -> service.validateLicenseNumber(" md/12345 ", "Doctor"));
    }

    @Test
    void testValidateLicenseNumber_Pharmacist_ValidFormat_Passes() {
        when(doctorRepository.existsByLicenseNumber("SLMC/PH/4321")).thenReturn(false);
        when(pharmacistRepository.existsByLicenseNumber("SLMC/PH/4321")).thenReturn(false);

        assertDoesNotThrow(() -> service.validateLicenseNumber(" slmc/ph/4321 ", "Pharmacist"));
    }

    @Test
    void testValidateLicenseNumber_InvalidFormat_Throws() {
        assertThrows(IllegalArgumentException.class, () -> service.validateLicenseNumber("INVALID!!!", "Doctor"));
        assertThrows(IllegalArgumentException.class, () -> service.validateLicenseNumber("INVALID!!!", "Pharmacist"));
    }

    @Test
    void testValidateLicenseNumber_DuplicateInDatabase_Throws() {
        when(pharmacistRepository.existsByLicenseNumber("PHC-0000")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.validateLicenseNumber("PHC-0000", "Pharmacist"));
        assertTrue(ex.getMessage().contains("already registered"));
    }
}
