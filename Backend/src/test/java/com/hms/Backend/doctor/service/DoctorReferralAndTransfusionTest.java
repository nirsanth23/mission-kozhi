package com.hms.Backend.doctor.service;

import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.doctor.dto.DoctorReferralCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorReferralDto;
import com.hms.Backend.doctor.model.BloodTransfusionRequest;
import com.hms.Backend.doctor.model.DoctorReferral;
import com.hms.Backend.doctor.repository.BloodTransfusionRequestRepository;
import com.hms.Backend.doctor.repository.DoctorReferralRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class DoctorReferralAndTransfusionTest {

    @InjectMocks private DoctorReferralService doctorReferralService;
    @InjectMocks private BloodTransfusionRequestService bloodTransfusionRequestService;

    @Mock private DoctorReferralRepository doctorReferralRepository;
    @Mock private DoctorRepository doctorRepository;
    @Mock private PatientRegistrationRepository patientRegistrationRepository;
    @Mock private BloodTransfusionRequestRepository bloodTransfusionRequestRepository;
    @Mock private com.hms.Backend.admin.repository.AdminNotificationRepository adminNotificationRepository;

    private void setupSecurityContext(String username) {
        Authentication auth = mock(Authentication.class);
        when(auth.getName()).thenReturn(username);
        when(auth.isAuthenticated()).thenReturn(true);
        SecurityContext context = mock(SecurityContext.class);
        when(context.getAuthentication()).thenReturn(auth);
        SecurityContextHolder.setContext(context);
    }

    @Test
    void testBloodTransfusion_InvalidQuantity_ThrowsException() {
        PatientRegistration patient = new PatientRegistration();
        patient.setPatientId("P100");
        when(patientRegistrationRepository.findByPatientId("P100")).thenReturn(Optional.of(patient));

        BloodTransfusionRequest request = new BloodTransfusionRequest();
        request.setPatientId("P100");
        request.setBloodGroup("A+");
        request.setUnits(0); // Zero units

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            bloodTransfusionRequestService.createRequest(request);
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Quantity in units must be greater than 0", ex.getReason());
    }

    @Test
    void testBloodTransfusion_DuplicatePrevention() {
        PatientRegistration patient = new PatientRegistration();
        patient.setPatientId("P100");
        when(patientRegistrationRepository.findByPatientId("P100")).thenReturn(Optional.of(patient));

        BloodTransfusionRequest existing = new BloodTransfusionRequest();
        existing.setPatientId("P100");
        existing.setBloodGroup("A+");
        existing.setUnits(2);
        existing.setCreatedAt(LocalDateTime.now().minusSeconds(2));

        BloodTransfusionRequest request = new BloodTransfusionRequest();
        request.setPatientId("P100");
        request.setBloodGroup("A+");
        request.setUnits(2);

        when(bloodTransfusionRequestRepository.findByPatientIdOrderByCreatedAtDesc("P100"))
                .thenReturn(Collections.singletonList(existing));

        BloodTransfusionRequest result = bloodTransfusionRequestService.createRequest(request);

        assertNotNull(result);
        assertEquals(existing.getCreatedAt(), result.getCreatedAt()); // Duplicate caught and returned original
        verify(bloodTransfusionRequestRepository, never()).save(request);
    }

    @Test
    void testDoctorReferral_SelfReferral_ThrowsException() {
        setupSecurityContext("DOC-100");

        DoctorReferralCreateRequestDto request = new DoctorReferralCreateRequestDto();
        request.setPatientCode("P100");
        request.setToDoctorCode("DOC-100"); // Referring to oneself

        PatientRegistration patient = new PatientRegistration();
        patient.setPatientId("P100");
        patient.setName("Alice Smith");

        Doctor doctor = new Doctor();
        doctor.setId(10L);
        doctor.setDoctorId("DOC-100");

        when(patientRegistrationRepository.findByPatientId("P100")).thenReturn(Optional.of(patient));
        when(doctorRepository.findByDoctorId("DOC-100")).thenReturn(Optional.of(doctor));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            doctorReferralService.createReferral(request);
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("You cannot refer a patient to yourself", ex.getReason());
    }
}
