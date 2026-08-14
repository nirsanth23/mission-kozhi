package com.hms.Backend.doctor.service;

import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.doctor.dto.DoctorAppointmentDto;
import com.hms.Backend.doctor.dto.DoctorNotificationDto;
import com.hms.Backend.doctor.model.DoctorInpatient;
import com.hms.Backend.doctor.model.Observation;
import com.hms.Backend.doctor.model.DoctorPatient;
import com.hms.Backend.doctor.repository.*;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class DoctorCoreServiceTest {

    @InjectMocks private DoctorAppointmentService doctorAppointmentService;
    @InjectMocks private DoctorInpatientService doctorInpatientService;
    @InjectMocks private ObservationService observationService;
    @InjectMocks private DoctorNotificationService doctorNotificationService;
    @InjectMocks private DoctorPatientService doctorPatientService;
    @InjectMocks private DoctorWardService doctorWardService;
    @InjectMocks private DoctorProfileService doctorProfileService;
    @InjectMocks private PatientTimelineService patientTimelineService;

    @Mock private PatientAppointmentRepository appointmentRepository;
    @Mock private DoctorProfileService mockDoctorProfileService;

    @Mock private DoctorInpatientRepository doctorInpatientRepository;
    @Mock private DischargedPatientRepository dischargedPatientRepository;
    @Mock private InpatientHistoryRepository historyRepository;

    @Mock private ObservationRepository observationRepository;
    @Mock private DoctorNotificationRepository doctorNotificationRepository;
    @Mock private DoctorPatientRepository doctorPatientRepository;
    @Mock private DoctorRepository doctorRepository;

    @Test
    void testDoctorAppointment_CreateAppointment_ThrowsUnsupportedException() {
        assertThrows(UnsupportedOperationException.class, () -> {
            doctorAppointmentService.createAppointment(new DoctorAppointmentDto());
        });
    }

    @Test
    void testDoctorInpatient_DischargePatient_NoActiveAdmission_ThrowsException() {
        when(doctorInpatientRepository.findFirstByPatientIdAndStatusOrderByIdDesc("P100", "In Ward"))
                .thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            doctorInpatientService.dischargePatient("P100", 123L);
        });

        assertEquals("No active admission found for patient P100", ex.getMessage());
    }

    @Test
    void testObservationService_CreateAndGet() {
        Observation obs = new Observation();
        obs.setVisitId(5L);
        obs.setNotes("Stable condition");

        when(observationRepository.save(obs)).thenReturn(obs);
        when(observationRepository.findByVisitIdOrderByRecordedAtDesc(5L))
                .thenReturn(Collections.singletonList(obs));

        Observation created = observationService.createObservation(obs);
        assertNotNull(created);
        assertEquals("Stable condition", created.getNotes());

        List<Observation> list = observationService.getObservationsByVisitId(5L);
        assertEquals(1, list.size());
        assertEquals("Stable condition", list.get(0).getNotes());
    }

    @Test
    void testDoctorNotification_MissingFields_ThrowsException() {
        DoctorNotificationDto notification = new DoctorNotificationDto();
        notification.setTitle(""); // empty title

        assertThrows(ResponseStatusException.class, () -> {
            doctorNotificationService.createNotification(notification);
        });
    }

    @Test
    void testDoctorPatientService_GetPatients() {
        DoctorPatient patient = new DoctorPatient();
        patient.setId(10L);
        patient.setPatientCode("P100");
        patient.setName("Alice");

        when(doctorPatientRepository.findAll(any(org.springframework.data.domain.Sort.class)))
                .thenReturn(Collections.singletonList(patient));

        var patients = doctorPatientService.getPatients();
        assertNotNull(patients);
        assertEquals(1, patients.size());
        assertEquals("Alice", patients.get(0).getName());
    }
}
