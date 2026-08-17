package com.hms.Backend.nurse.controller;

import com.hms.Backend.admin.model.AdminServiceNursePricing;
import com.hms.Backend.admin.repository.AdminServiceNursePricingRepository;
import com.hms.Backend.doctor.model.DressingRequest;
import com.hms.Backend.doctor.repository.DressingRequestRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.dto.NursePatientResponseDto;
import com.hms.Backend.nurse.dto.NurseServiceChargeRequest;
import com.hms.Backend.nurse.model.NurseExtraService;
import com.hms.Backend.nurse.service.NurseContextService;
import com.hms.Backend.nurse.service.NurseExtraServiceService;
import com.hms.Backend.nurse.service.NursePatientService;
import com.hms.Backend.receptionist.service.NurseServicePaymentService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class NurseServiceChargeControllerTest {

    @Mock
    private NurseExtraServiceService nurseExtraServiceService;

    @Mock
    private NurseContextService nurseContextService;

    @Mock
    private NursePatientService nursePatientService;

    @Mock
    private AdminServiceNursePricingRepository pricingRepository;

    @Mock
    private NurseServicePaymentService nurseServicePaymentService;

    @Mock
    private DressingRequestRepository dressingRequestRepository;

    @InjectMocks
    private NurseServiceChargeController controller;

    private NurseServiceChargeRequest validRequest;
    private NurseContextDto context;
    private AdminServiceNursePricing pricing;
    private DressingRequest dressingRequest;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("nurse1", "password")
        );

        validRequest = new NurseServiceChargeRequest();
        validRequest.setPatientId("PAT001");
        validRequest.setPatientType("OUTPATIENT");
        validRequest.setServiceId("1");
        validRequest.setQuantity(1);
        validRequest.setDressingRequestId(10L);

        context = new NurseContextDto();
        context.setAssignmentType("DRESSING_NURSE");
        context.setAssignedWardId(101L);
        context.setNurseName("Nurse One");

        pricing = new AdminServiceNursePricing();
        pricing.setId(1L);
        pricing.setItemName("Simple Dressing");
        pricing.setCharge(new BigDecimal("500.00"));
        pricing.setStatus("Active");

        dressingRequest = new DressingRequest();
        dressingRequest.setId(10L);
        dressingRequest.setPatientId("PAT001");
        dressingRequest.setStatus("Accepted");
        dressingRequest.setDressingRoomId(101L);
    }

    @Test
    void testCreateCharge_Success() {
        when(nurseContextService.getContextForNurse(anyString())).thenReturn(context);
        when(nursePatientService.validateServiceChargePatientScope(anyString(), anyString(), anyString(), any())).thenReturn(true);
        when(pricingRepository.findById(1L)).thenReturn(Optional.of(pricing));
        when(dressingRequestRepository.findById(10L)).thenReturn(Optional.of(dressingRequest));
        when(nurseExtraServiceService.saveService(any())).thenAnswer(i -> i.getArguments()[0]);

        NursePatientResponseDto patient = new NursePatientResponseDto();
        patient.setPatientId("PAT001");
        patient.setPatientName("John Doe");
        when(nursePatientService.getServiceChargePatientsForNurse(anyString(), any()))
            .thenReturn(Collections.singletonList(patient));

        NurseExtraService result = controller.createServiceCharge(validRequest).getBody();

        assertNotNull(result);
        assertEquals(10L, result.getDressingRequestId());
        assertEquals("PENDING_BILLING", result.getStatus());
    }

    @Test
    void testCreateCharge_WrongStatus() {
        dressingRequest.setStatus("Pending"); // Should be Accepted

        when(nurseContextService.getContextForNurse(anyString())).thenReturn(context);
        when(nursePatientService.validateServiceChargePatientScope(anyString(), anyString(), anyString(), any())).thenReturn(true);
        when(dressingRequestRepository.findById(10L)).thenReturn(Optional.of(dressingRequest));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            controller.createServiceCharge(validRequest);
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertTrue(ex.getReason().contains("Accepted state"));
    }

    @Test
    void testCreateCharge_WrongPatient() {
        dressingRequest.setPatientId("PAT002"); // Mismatch

        when(nurseContextService.getContextForNurse(anyString())).thenReturn(context);
        when(nursePatientService.validateServiceChargePatientScope(anyString(), anyString(), anyString(), any())).thenReturn(true);
        when(dressingRequestRepository.findById(10L)).thenReturn(Optional.of(dressingRequest));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            controller.createServiceCharge(validRequest);
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertTrue(ex.getReason().contains("Patient ID mismatch"));
    }

    @Test
    void testCreateCharge_WrongRoom() {
        dressingRequest.setDressingRoomId(999L); // Mismatch

        when(nurseContextService.getContextForNurse(anyString())).thenReturn(context);
        when(nursePatientService.validateServiceChargePatientScope(anyString(), anyString(), anyString(), any())).thenReturn(true);
        when(dressingRequestRepository.findById(10L)).thenReturn(Optional.of(dressingRequest));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            controller.createServiceCharge(validRequest);
        });

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        assertTrue(ex.getReason().contains("Room mismatch"));
    }
}
