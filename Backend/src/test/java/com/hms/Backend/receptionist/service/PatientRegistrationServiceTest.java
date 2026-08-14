package com.hms.Backend.receptionist.service;

import com.hms.Backend.patient_portal.service.PatientPortalService;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class PatientRegistrationServiceTest {

    @InjectMocks
    private PatientRegistrationService patientRegistrationService;

    @Mock
    private PatientRegistrationRepository patientRegistrationRepository;

    @Mock
    private PatientPortalService patientPortalService;

    @Test
    void testGetAllPatients() {
        PatientRegistration p1 = new PatientRegistration();
        p1.setPatientId("HMS1");
        PatientRegistration p2 = new PatientRegistration();
        p2.setPatientId("HMS2");

        when(patientRegistrationRepository.findAll()).thenReturn(Arrays.asList(p1, p2));

        List<PatientRegistration> result = patientRegistrationService.getAllPatients();

        assertEquals(2, result.size());
        verify(patientRegistrationRepository, times(1)).findAll();
    }

    @Test
    void testRegisterPatient_NewPatient_Success() {
        PatientRegistration patient = new PatientRegistration();
        patient.setNic("123456789V");
        patient.setName("Jane Doe");
        patient.setEmail("jane@example.com");

        PatientRegistration lastPatient = new PatientRegistration();
        lastPatient.setPatientId("HMS9");

        when(patientRegistrationRepository.findLastPatientByNumericId()).thenReturn(Optional.of(lastPatient));
        when(patientRegistrationRepository.findById("123456789V")).thenReturn(Optional.empty());
        when(patientRegistrationRepository.save(any(PatientRegistration.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PatientRegistration result = patientRegistrationService.registerPatient(patient);

        assertNotNull(result);
        assertEquals("HMS10", result.getPatientId());
        verify(patientRegistrationRepository, times(1)).save(patient);
        verify(patientPortalService, times(1)).createPortalAccountForReceptionistPatient("HMS10", "Jane Doe", "jane@example.com");
    }

    @Test
    void testRegisterPatient_DuplicateNic_ThrowsException() {
        PatientRegistration patient = new PatientRegistration();
        patient.setNic("123456789V");
        patient.setPatientId("HMS5");

        PatientRegistration existingPatient = new PatientRegistration();
        existingPatient.setNic("123456789V");

        when(patientRegistrationRepository.findById("123456789V")).thenReturn(Optional.of(existingPatient));

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            patientRegistrationService.registerPatient(patient);
        });

        assertEquals("Patient with this NIC already exists.", ex.getMessage());
        verify(patientRegistrationRepository, never()).save(any(PatientRegistration.class));
    }

    @Test
    void testGetNextPatientId_EmptyTable_ReturnsHMS1() {
        when(patientRegistrationRepository.findLastPatientByNumericId()).thenReturn(Optional.empty());

        String nextId = patientRegistrationService.getNextPatientId();

        assertEquals("HMS1", nextId);
    }

    @Test
    void testGetNextPatientId_ExistingPatients_IncrementsCorrectly() {
        PatientRegistration lastPatient = new PatientRegistration();
        lastPatient.setPatientId("HMS42");

        when(patientRegistrationRepository.findLastPatientByNumericId()).thenReturn(Optional.of(lastPatient));

        String nextId = patientRegistrationService.getNextPatientId();

        assertEquals("HMS43", nextId);
    }

    @Test
    void testGetNextPatientId_MalformedLastId_ReturnsHMS1() {
        PatientRegistration lastPatient = new PatientRegistration();
        lastPatient.setPatientId("INVALID_ID");

        when(patientRegistrationRepository.findLastPatientByNumericId()).thenReturn(Optional.of(lastPatient));

        String nextId = patientRegistrationService.getNextPatientId();

        assertEquals("HMS1", nextId);
    }

    @Test
    void testGetPatientByNic() {
        PatientRegistration patient = new PatientRegistration();
        patient.setNic("123456789V");

        when(patientRegistrationRepository.findById("123456789V")).thenReturn(Optional.of(patient));

        PatientRegistration result = patientRegistrationService.getPatientByNic("123456789V");

        assertNotNull(result);
        assertEquals("123456789V", result.getNic());
    }

    @Test
    void testGetPatientById() {
        PatientRegistration patient = new PatientRegistration();
        patient.setPatientId("HMS10");

        when(patientRegistrationRepository.findByPatientId("HMS10")).thenReturn(Optional.of(patient));

        Optional<PatientRegistration> result = patientRegistrationService.getPatientById("HMS10");

        assertTrue(result.isPresent());
        assertEquals("HMS10", result.get().getPatientId());
    }

    @Test
    void testUpdatePatient_Success() {
        PatientRegistration existing = new PatientRegistration();
        existing.setNic("123456789V");
        existing.setName("Old Name");

        PatientRegistration updatedDetails = new PatientRegistration();
        updatedDetails.setName("New Name");
        updatedDetails.setEmail("new@example.com");

        when(patientRegistrationRepository.findById("123456789V")).thenReturn(Optional.of(existing));
        when(patientRegistrationRepository.save(any(PatientRegistration.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PatientRegistration result = patientRegistrationService.updatePatient("123456789V", updatedDetails);

        assertNotNull(result);
        assertEquals("New Name", result.getName());
        assertEquals("new@example.com", result.getEmail());
    }

    @Test
    void testUpdatePatient_NotFound_ThrowsException() {
        PatientRegistration updatedDetails = new PatientRegistration();

        when(patientRegistrationRepository.findById("123456789V")).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            patientRegistrationService.updatePatient("123456789V", updatedDetails);
        });

        assertEquals("Patient not found", ex.getMessage());
        verify(patientRegistrationRepository, never()).save(any(PatientRegistration.class));
    }

    @Test
    void testUpdateInsurance_Success() {
        PatientRegistration existing = new PatientRegistration();
        existing.setPatientId("HMS10");

        when(patientRegistrationRepository.findByPatientId("HMS10")).thenReturn(Optional.of(existing));
        when(patientRegistrationRepository.save(any(PatientRegistration.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PatientRegistration result = patientRegistrationService.updateInsurance("HMS10", "Allianz", "POL123", "Premium");

        assertNotNull(result);
        assertEquals("Allianz", result.getInsuranceProvider());
        assertEquals("POL123", result.getInsurancePolicyNumber());
        assertEquals("Premium", result.getInsuranceCoverageType());
    }

    @Test
    void testUpdateInsurance_NotFound_ThrowsException() {
        when(patientRegistrationRepository.findByPatientId("HMS10")).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            patientRegistrationService.updateInsurance("HMS10", "Allianz", "POL123", "Premium");
        });

        assertEquals("Patient not found with ID: HMS10", ex.getMessage());
        verify(patientRegistrationRepository, never()).save(any(PatientRegistration.class));
    }

    @Test
    void testDeletePatient() {
        patientRegistrationService.deletePatient("123456789V");

        verify(patientRegistrationRepository, times(1)).deleteById("123456789V");
    }
}
