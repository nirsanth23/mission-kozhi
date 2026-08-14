package com.hms.Backend.doctor.service;

import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.doctor.model.*;
import com.hms.Backend.doctor.repository.*;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * High-priority tests for DoctorInpatientService covering:
 *  - admitPatient(): new admission (sets status, date, logs ADMITTED history)
 *  - admitPatient(): re-admit to different ward (updates ward, logs MOVED)
 *  - admitPatient(): resolves patient name from registration table
 *  - dischargePatient(): full happy path (DischargedPatient created, inpatient deleted, DISCHARGED logged)
 *  - dischargePatient(): no active admission throws RuntimeException
 */
@ExtendWith(MockitoExtension.class)
@org.mockito.junit.jupiter.MockitoSettings(strictness = org.mockito.quality.Strictness.LENIENT)
class DoctorInpatientServiceExtendedTest {

    @InjectMocks
    private DoctorInpatientService service;

    @Mock private DoctorInpatientRepository repository;
    @Mock private DoctorRepository doctorRepository;
    @Mock private PatientRegistrationRepository patientRegistrationRepository;
    @Mock private DischargedPatientRepository dischargedPatientRepository;
    @Mock private InpatientHistoryRepository historyRepository;
    @Mock private PatientVisitRepository visitRepository;

    private DoctorInpatient buildInpatient(String patientId, String ward, String status) {
        DoctorInpatient ip = new DoctorInpatient();
        ip.setPatientId(patientId);
        ip.setPatientName("Alice Test");
        ip.setWard(ward);
        ip.setBed("Bed-A");
        ip.setStatus(status);
        ip.setDiagnosis("Fever");
        ip.setDoctorId("HMS-DOC-001");
        ip.setDoctorName("Dr. Silva");
        return ip;
    }

    // ─── admitPatient — new admission ─────────────────────────────────────────

    @Test
    void testAdmitPatient_NewAdmission_SetsDefaultStatusAndDate() {
        DoctorInpatient payload = buildInpatient("PAT-001", "Ward-A", null);
        payload.setStatus(null); // should default to "In Ward"
        payload.setAdmissionDate(null); // should auto-set

        // No existing "In Ward" admission
        when(repository.findFirstByPatientIdAndStatusOrderByIdDesc("PAT-001", "In Ward"))
                .thenReturn(Optional.empty());
        // No registered patient (name resolved from payload)
        when(patientRegistrationRepository.findByPatientId("PAT-001"))
                .thenReturn(Optional.empty());
        when(repository.save(any(DoctorInpatient.class))).thenAnswer(inv -> {
            DoctorInpatient ip = inv.getArgument(0);
            ip.setId(10L);
            return ip;
        });
        when(historyRepository.save(any(InpatientHistory.class))).thenAnswer(inv -> inv.getArgument(0));
        // No authenticated doctor — falls back to null
        when(doctorRepository.findByDoctorId(any())).thenReturn(Optional.empty());
        when(doctorRepository.findTopByOrderByIdAsc()).thenReturn(Optional.empty());

        DoctorInpatient result = service.admitPatient(payload);

        assertNotNull(result);
        assertEquals("In Ward", result.getStatus());
        assertNotNull(result.getAdmissionDate()); // auto-set
        verify(repository, times(1)).save(any(DoctorInpatient.class));
        // History entry created
        ArgumentCaptor<InpatientHistory> histCaptor = ArgumentCaptor.forClass(InpatientHistory.class);
        verify(historyRepository, times(1)).save(histCaptor.capture());
        assertEquals("ADMITTED", histCaptor.getValue().getActionType());
    }

    @Test
    void testAdmitPatient_NewAdmission_ResolvesPatientNameFromRegistration() {
        DoctorInpatient payload = buildInpatient("PAT-002", "Ward-B", null);
        payload.setPatientName("Old Cached Name");

        PatientRegistration reg = new PatientRegistration();
        reg.setPatientId("PAT-002");
        reg.setName("Correct Name From Registry");

        when(repository.findFirstByPatientIdAndStatusOrderByIdDesc("PAT-002", "In Ward"))
                .thenReturn(Optional.empty());
        when(patientRegistrationRepository.findByPatientId("PAT-002"))
                .thenReturn(Optional.of(reg));
        when(repository.save(any(DoctorInpatient.class))).thenAnswer(inv -> inv.getArgument(0));
        when(historyRepository.save(any(InpatientHistory.class))).thenAnswer(inv -> inv.getArgument(0));
        when(doctorRepository.findByDoctorId(any())).thenReturn(Optional.empty());
        when(doctorRepository.findTopByOrderByIdAsc()).thenReturn(Optional.empty());

        DoctorInpatient result = service.admitPatient(payload);

        assertEquals("Correct Name From Registry", result.getPatientName());
    }

    // ─── admitPatient — re-admit (MOVED) ──────────────────────────────────────

    @Test
    void testAdmitPatient_ExistingActiveAdmission_MovesToNewWard() {
        DoctorInpatient existing = buildInpatient("PAT-003", "Ward-A", "In Ward");
        existing.setId(5L);

        DoctorInpatient payload = buildInpatient("PAT-003", "Ward-B", null); // moving to Ward-B

        when(repository.findFirstByPatientIdAndStatusOrderByIdDesc("PAT-003", "In Ward"))
                .thenReturn(Optional.of(existing));
        when(patientRegistrationRepository.findByPatientId("PAT-003"))
                .thenReturn(Optional.empty());
        when(repository.save(any(DoctorInpatient.class))).thenAnswer(inv -> inv.getArgument(0));
        when(historyRepository.save(any(InpatientHistory.class))).thenAnswer(inv -> inv.getArgument(0));
        when(doctorRepository.findByDoctorId(any())).thenReturn(Optional.empty());
        when(doctorRepository.findTopByOrderByIdAsc()).thenReturn(Optional.empty());

        DoctorInpatient result = service.admitPatient(payload);

        assertEquals("Ward-B", result.getWard());
        assertNull(result.getBed()); // bed cleared on move
        // History MOVED logged
        ArgumentCaptor<InpatientHistory> histCaptor = ArgumentCaptor.forClass(InpatientHistory.class);
        verify(historyRepository, times(1)).save(histCaptor.capture());
        assertEquals("MOVED", histCaptor.getValue().getActionType());
    }

    // ─── dischargePatient ─────────────────────────────────────────────────────

    @Test
    void testDischargePatient_ActiveAdmission_CreatesDischargedRecordAndDeletesInpatient() {
        DoctorInpatient existing = buildInpatient("PAT-004", "Ward-C", "In Ward");
        existing.setId(20L);

        when(repository.findFirstByPatientIdAndStatusOrderByIdDesc("PAT-004", "In Ward"))
                .thenReturn(Optional.of(existing));
        when(dischargedPatientRepository.save(any(DischargedPatient.class))).thenAnswer(inv -> inv.getArgument(0));
        doNothing().when(repository).delete(existing);
        when(historyRepository.save(any(InpatientHistory.class))).thenAnswer(inv -> inv.getArgument(0));
        when(doctorRepository.findByDoctorId(any())).thenReturn(Optional.empty());
        when(doctorRepository.findTopByOrderByIdAsc()).thenReturn(Optional.empty());

        DoctorInpatient result = service.dischargePatient("PAT-004", 100L);

        assertNotNull(result);
        // DischargedPatient created
        ArgumentCaptor<DischargedPatient> dischCaptor = ArgumentCaptor.forClass(DischargedPatient.class);
        verify(dischargedPatientRepository, times(1)).save(dischCaptor.capture());
        assertEquals("PAT-004", dischCaptor.getValue().getPatientId());
        assertNotNull(dischCaptor.getValue().getDischargeDate());

        // Inpatient deleted
        verify(repository, times(1)).delete(existing);

        // History DISCHARGED logged
        ArgumentCaptor<InpatientHistory> histCaptor = ArgumentCaptor.forClass(InpatientHistory.class);
        verify(historyRepository, times(1)).save(histCaptor.capture());
        assertEquals("DISCHARGED", histCaptor.getValue().getActionType());
    }

    @Test
    void testDischargePatient_NoActiveAdmission_ThrowsRuntimeException() {
        when(repository.findFirstByPatientIdAndStatusOrderByIdDesc("PAT-005", "In Ward"))
                .thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> service.dischargePatient("PAT-005", null));
        assertTrue(ex.getMessage().contains("No active admission found for patient PAT-005"));
    }
}
