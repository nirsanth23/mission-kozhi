package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.dto.DoctorAppointmentDto;
import com.hms.Backend.doctor.dto.DoctorProfileDto;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Additional tests for DoctorAppointmentService covering:
 *  - updateAppointment(): status update, diagnosis update, not found
 *  - deleteAppointment(): success and not found
 */
@ExtendWith(MockitoExtension.class)
@org.mockito.junit.jupiter.MockitoSettings(strictness = org.mockito.quality.Strictness.LENIENT)
class DoctorAppointmentServiceExtendedTest {

    @InjectMocks
    private DoctorAppointmentService service;

    @Mock private PatientAppointmentRepository appointmentRepository;
    @Mock private DoctorProfileService doctorProfileService;
    @Mock private PatientRegistrationRepository patientRegistrationRepository;

    private PatientAppointment buildAppointment(String id, String status) {
        PatientAppointment appt = new PatientAppointment();
        appt.setAppointmentId(id);
        appt.setPatientName("John Doe");
        appt.setDoctorName("Dr. Silva");
        appt.setStatus(status);
        appt.setNotes("Initial notes");
        return appt;
    }

    // ─── updateAppointment ────────────────────────────────────────────────────

    @Test
    void testUpdateAppointment_UpdatesStatus() {
        PatientAppointment appt = buildAppointment("APT-001", "Scheduled");
        when(appointmentRepository.findById("APT-001")).thenReturn(Optional.of(appt));
        when(appointmentRepository.save(any(PatientAppointment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(patientRegistrationRepository.findByPatientId(any())).thenReturn(Optional.empty());

        DoctorAppointmentDto payload = new DoctorAppointmentDto();
        payload.setStatus("Completed");

        DoctorAppointmentDto result = service.updateAppointment("APT-001", payload);

        assertEquals("Completed", result.getStatus());
        verify(appointmentRepository, times(1)).save(any(PatientAppointment.class));
    }

    @Test
    void testUpdateAppointment_UpdatesDiagnosis() {
        PatientAppointment appt = buildAppointment("APT-002", "Ongoing");
        when(appointmentRepository.findById("APT-002")).thenReturn(Optional.of(appt));
        when(appointmentRepository.save(any(PatientAppointment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(patientRegistrationRepository.findByPatientId(any())).thenReturn(Optional.empty());

        DoctorAppointmentDto payload = new DoctorAppointmentDto();
        payload.setDiagnosis("Hypertension confirmed");

        DoctorAppointmentDto result = service.updateAppointment("APT-002", payload);

        // diagnosis maps to notes field
        assertNotNull(result);
        verify(appointmentRepository, times(1)).save(any(PatientAppointment.class));
    }

    @Test
    void testUpdateAppointment_NotFound_Throws404() {
        when(appointmentRepository.findById("INVALID")).thenReturn(Optional.empty());

        DoctorAppointmentDto payload = new DoctorAppointmentDto();
        payload.setStatus("Cancelled");

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.updateAppointment("INVALID", payload));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
        assertEquals("Appointment not found", ex.getReason());
    }

    @Test
    void testUpdateAppointment_UpdatesNotes() {
        PatientAppointment appt = buildAppointment("APT-003", "Scheduled");
        when(appointmentRepository.findById("APT-003")).thenReturn(Optional.of(appt));
        when(appointmentRepository.save(any(PatientAppointment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(patientRegistrationRepository.findByPatientId(any())).thenReturn(Optional.empty());

        DoctorAppointmentDto payload = new DoctorAppointmentDto();
        payload.setNotes("Follow-up in 2 weeks");

        service.updateAppointment("APT-003", payload);

        assertEquals("Follow-up in 2 weeks", appt.getNotes());
    }

    // ─── deleteAppointment ────────────────────────────────────────────────────

    @Test
    void testDeleteAppointment_Exists_DeletesSuccessfully() {
        PatientAppointment appt = buildAppointment("APT-004", "Scheduled");
        when(appointmentRepository.findById("APT-004")).thenReturn(Optional.of(appt));
        doNothing().when(appointmentRepository).delete(appt);

        assertDoesNotThrow(() -> service.deleteAppointment("APT-004"));
        verify(appointmentRepository, times(1)).delete(appt);
    }

    @Test
    void testDeleteAppointment_NotFound_Throws404() {
        when(appointmentRepository.findById("GHOST")).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.deleteAppointment("GHOST"));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
        assertEquals("Appointment not found", ex.getReason());
    }

    // ─── createAppointment (UnsupportedOperation guard) ──────────────────────

    @Test
    void testCreateAppointment_AlwaysThrowsUnsupportedOperation() {
        assertThrows(UnsupportedOperationException.class,
                () -> service.createAppointment(new DoctorAppointmentDto()));
    }
}
