package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.model.*;
import com.hms.Backend.doctor.repository.*;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * High-priority tests for PatientVisitService covering:
 *  - createConsultationVisit(): new visit, returns existing if ongoing found
 *  - saveConsultation(): success path, not-found, null visitId, status normalization
 *  - addVisitNote(): success, no text or attachments throws, not-found visit
 *  - getVisitOrThrow(): null id, not found
 */
@ExtendWith(MockitoExtension.class)
@org.mockito.junit.jupiter.MockitoSettings(strictness = org.mockito.quality.Strictness.LENIENT)
class PatientVisitServiceExtendedTest {

    @InjectMocks
    private PatientVisitService service;

    @Mock private PatientVisitRepository patientVisitRepository;
    @Mock private DoctorConsultationRepository doctorConsultationRepository;
    @Mock private DoctorVisitNoteRepository doctorVisitNoteRepository;
    @Mock private DoctorPrescriptionRepository doctorPrescriptionRepository;
    @Mock private DoctorLabRequestRepository doctorLabRequestRepository;
    @Mock private DoctorReferralRepository doctorReferralRepository;
    @Mock private DoctorVisitNoteAttachmentRepository doctorVisitNoteAttachmentRepository;
    @Mock private InpatientHistoryRepository inpatientHistoryRepository;
    @Mock private DoctorInpatientRepository doctorInpatientRepository;
    @Mock private DischargedPatientRepository dischargedPatientRepository;

    private PatientVisit buildVisit(Long id, String patientCode, String doctorCode, String status) {
        PatientVisit v = new PatientVisit();
        v.setVisitId(id);
        v.setPatientCode(patientCode);
        v.setDoctorCode(doctorCode);
        v.setStatus(status);
        return v;
    }

    // ─── createConsultationVisit ──────────────────────────────────────────────

    @Test
    void testCreateConsultationVisit_NoExisting_CreatesNewVisit() {
        when(patientVisitRepository.findOngoingConsultationVisits("PAT-001", "HMS-DOC-001"))
                .thenReturn(Collections.emptyList());
        when(patientVisitRepository.save(any(PatientVisit.class))).thenAnswer(inv -> {
            PatientVisit v = inv.getArgument(0);
            v.setVisitId(1L);
            return v;
        });

        PatientVisit result = service.createConsultationVisit("PAT-001", "HMS-DOC-001", "consultation");

        assertNotNull(result);
        assertEquals("PAT-001", result.getPatientCode());
        assertEquals("HMS-DOC-001", result.getDoctorCode());
        assertEquals("ongoing", result.getStatus());
        assertEquals("consultation", result.getVisitType());
        verify(patientVisitRepository, times(1)).save(any(PatientVisit.class));
    }

    @Test
    void testCreateConsultationVisit_ExistingOngoing_ReturnsExisting() {
        PatientVisit existing = buildVisit(99L, "PAT-001", "HMS-DOC-001", "ongoing");
        when(patientVisitRepository.findOngoingConsultationVisits("PAT-001", "HMS-DOC-001"))
                .thenReturn(List.of(existing));

        PatientVisit result = service.createConsultationVisit("PAT-001", "HMS-DOC-001", "consultation");

        assertSame(existing, result);
        verify(patientVisitRepository, never()).save(any()); // should NOT create a new one
    }

    @Test
    void testCreateConsultationVisit_NullVisitType_DefaultsToConsultation() {
        when(patientVisitRepository.findOngoingConsultationVisits("PAT-002", "HMS-DOC-002"))
                .thenReturn(Collections.emptyList());
        when(patientVisitRepository.save(any(PatientVisit.class))).thenAnswer(inv -> inv.getArgument(0));

        PatientVisit result = service.createConsultationVisit("PAT-002", "HMS-DOC-002", null);

        assertEquals("consultation", result.getVisitType());
    }

    @Test
    void testCreateConsultationVisit_BlankPatientCode_ThrowsBadRequest() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.createConsultationVisit("  ", "HMS-DOC-001", "consultation"));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void testCreateConsultationVisit_BlankDoctorCode_ThrowsBadRequest() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.createConsultationVisit("PAT-001", null, "consultation"));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    // ─── saveConsultation ─────────────────────────────────────────────────────

    @Test
    void testSaveConsultation_ValidVisit_UpdatesDiagnosisAndStatus() {
        PatientVisit visit = buildVisit(10L, "PAT-001", "HMS-DOC-001", "ongoing");
        when(patientVisitRepository.findById(10L)).thenReturn(Optional.of(visit));
        when(patientVisitRepository.save(any(PatientVisit.class))).thenAnswer(inv -> inv.getArgument(0));
        when(doctorConsultationRepository.findByVisitId(10L)).thenReturn(Optional.empty());
        when(doctorConsultationRepository.save(any(DoctorConsultation.class))).thenAnswer(inv -> inv.getArgument(0));

        PatientVisit result = service.saveConsultation(10L, "Fever diagnosed", "completed");

        assertEquals("Fever diagnosed", result.getNotes());
        assertEquals("completed", result.getStatus());
        verify(doctorConsultationRepository, times(1)).save(any(DoctorConsultation.class));
    }

    @Test
    void testSaveConsultation_NullStatus_DefaultsToCompleted() {
        PatientVisit visit = buildVisit(11L, "PAT-002", "HMS-DOC-002", "ongoing");
        when(patientVisitRepository.findById(11L)).thenReturn(Optional.of(visit));
        when(patientVisitRepository.save(any(PatientVisit.class))).thenAnswer(inv -> inv.getArgument(0));
        when(doctorConsultationRepository.findByVisitId(11L)).thenReturn(Optional.empty());
        when(doctorConsultationRepository.save(any(DoctorConsultation.class))).thenAnswer(inv -> inv.getArgument(0));

        PatientVisit result = service.saveConsultation(11L, "Flu", null);

        assertEquals("completed", result.getStatus());
    }

    @Test
    void testSaveConsultation_ExistingConsultation_UpdatesExisting() {
        PatientVisit visit = buildVisit(12L, "PAT-003", "HMS-DOC-003", "ongoing");
        DoctorConsultation existing = new DoctorConsultation();
        existing.setVisitId(12L);
        existing.setDiagnosis("Old Diagnosis");

        when(patientVisitRepository.findById(12L)).thenReturn(Optional.of(visit));
        when(patientVisitRepository.save(any(PatientVisit.class))).thenAnswer(inv -> inv.getArgument(0));
        when(doctorConsultationRepository.findByVisitId(12L)).thenReturn(Optional.of(existing));
        when(doctorConsultationRepository.save(any(DoctorConsultation.class))).thenAnswer(inv -> inv.getArgument(0));

        service.saveConsultation(12L, "Updated Diagnosis", "saved");

        assertEquals("Updated Diagnosis", existing.getDiagnosis());
    }

    @Test
    void testSaveConsultation_VisitNotFound_Throws404() {
        when(patientVisitRepository.findById(999L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.saveConsultation(999L, "Diagnosis", "completed"));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
        assertEquals("Visit not found", ex.getReason());
    }

    // ─── getVisitOrThrow ──────────────────────────────────────────────────────

    @Test
    void testGetVisitOrThrow_NullId_ThrowsBadRequest() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.getVisitOrThrow(null));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("visitId is required", ex.getReason());
    }

    @Test
    void testGetVisitOrThrow_NotFound_Throws404() {
        when(patientVisitRepository.findById(404L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.getVisitOrThrow(404L));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
        assertEquals("Visit not found", ex.getReason());
    }

    @Test
    void testGetVisitOrThrow_Found_ReturnsVisit() {
        PatientVisit visit = buildVisit(5L, "PAT-005", "HMS-DOC-005", "ongoing");
        when(patientVisitRepository.findById(5L)).thenReturn(Optional.of(visit));

        PatientVisit result = service.getVisitOrThrow(5L);
        assertSame(visit, result);
    }

    // ─── addVisitNote ─────────────────────────────────────────────────────────

    @Test
    void testAddVisitNote_NullTextAndNoAttachments_ThrowsBadRequest() {
        PatientVisit visit = buildVisit(20L, "PAT-001", "HMS-DOC-001", "ongoing");
        when(patientVisitRepository.findById(20L)).thenReturn(Optional.of(visit));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.addVisitNote(20L, null, null));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("noteText or attachments are required", ex.getReason());
    }

    @Test
    void testAddVisitNote_BlankTextAndNoAttachments_ThrowsBadRequest() {
        PatientVisit visit = buildVisit(21L, "PAT-001", "HMS-DOC-001", "ongoing");
        when(patientVisitRepository.findById(21L)).thenReturn(Optional.of(visit));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.addVisitNote(21L, "  ", Collections.emptyList()));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void testAddVisitNote_WithText_SavesNoteSuccessfully() {
        PatientVisit visit = buildVisit(22L, "PAT-001", "HMS-DOC-001", "ongoing");
        when(patientVisitRepository.findById(22L)).thenReturn(Optional.of(visit));

        DoctorVisitNote savedNote = new DoctorVisitNote();
        savedNote.setId(55L);
        savedNote.setNoteText("Patient stable");
        savedNote.setVisitId(22L);
        when(doctorVisitNoteRepository.save(any(DoctorVisitNote.class))).thenReturn(savedNote);

        DoctorVisitNote result = service.addVisitNote(22L, "Patient stable", null);

        assertNotNull(result);
        assertEquals("Patient stable", result.getNoteText());
        verify(doctorVisitNoteRepository, times(1)).save(any(DoctorVisitNote.class));
    }

    @Test
    void testAddVisitNote_VisitNotFound_Throws404() {
        when(patientVisitRepository.findById(999L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.addVisitNote(999L, "Some note", null));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }
}
