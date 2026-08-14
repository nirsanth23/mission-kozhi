package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.dto.DoctorLabRequestCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorPrescriptionCreateRequestDto;
import com.hms.Backend.doctor.repository.DoctorLabRequestRepository;
import com.hms.Backend.doctor.repository.DoctorPrescriptionRepository;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class DoctorPrescriptionAndLabRequestTest {

    @InjectMocks private DoctorPrescriptionService doctorPrescriptionService;
    @InjectMocks private DoctorLabRequestService doctorLabRequestService;

    @Mock private MedicineRepository medicineRepository;
    @Mock private DoctorPrescriptionRepository doctorPrescriptionRepository;
    @Mock private PatientVisitService patientVisitService;

    @Mock private DoctorLabRequestRepository requestRepository;
    @Mock private PatientRegistrationRepository patientRepository;

    @Test
    void testPrescription_NullPayload_ThrowsException() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            doctorPrescriptionService.createPrescription(null);
        });
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Prescription payload is required", ex.getReason());
    }

    @Test
    void testPrescription_EmptyMedicines_ThrowsException() {
        DoctorPrescriptionCreateRequestDto request = new DoctorPrescriptionCreateRequestDto();
        request.setClientRequestId("REQ-100");
        request.setDoctorCode("DOC-100");
        request.setPatientCode("P100");
        request.setPatientName("Alice");
        request.setItems(Collections.emptyList()); // Empty list

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            doctorPrescriptionService.createPrescription(request);
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("At least one medicine is required", ex.getReason());
    }

    @Test
    void testLabRequest_PatientNotFound_ThrowsException() {
        DoctorLabRequestCreateRequestDto request = new DoctorLabRequestCreateRequestDto();
        request.setPatientCode("P999");

        when(patientRepository.findByPatientId("P999")).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            doctorLabRequestService.createLabRequest(request);
        });

        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
        assertEquals("Patient not found with ID: P999", ex.getReason());
    }
}
