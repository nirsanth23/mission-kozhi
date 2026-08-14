package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.model.PatientVisit;
import com.hms.Backend.doctor.model.TherapyPlan;
import com.hms.Backend.doctor.repository.PatientVisitRepository;
import com.hms.Backend.doctor.repository.TherapyPlanRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class TherapyPlanAndVisitTest {

    @InjectMocks private TherapyPlanService therapyPlanService;
    @InjectMocks private PatientVisitService patientVisitService;

    @Mock private TherapyPlanRepository therapyPlanRepository;
    @Mock private PatientVisitRepository patientVisitRepository;

    @Test
    void testTherapyPlan_MissingPatientCode_ThrowsException() {
        TherapyPlan plan = new TherapyPlan();
        plan.setPatientCode(""); // Empty patient code

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            therapyPlanService.createTherapyPlan(plan);
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Patient Code is required", ex.getReason());
    }

    @Test
    void testTherapyPlan_EndDateBeforeStartDate_ThrowsException() {
        TherapyPlan plan = new TherapyPlan();
        plan.setPatientCode("P100");
        plan.setPatientName("Alice");
        plan.setDiagnosis("Muscle Spasm");
        plan.setTherapyType("Physiotherapy");
        plan.setFrequency(3);
        plan.setStartDate(LocalDate.parse("2026-08-20"));
        plan.setEndDate(LocalDate.parse("2026-08-10")); // End date before start date

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            therapyPlanService.createTherapyPlan(plan);
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("End Date cannot be before Start Date", ex.getReason());
    }

    @Test
    void testCancelVisit_NotOngoing_ThrowsException() {
        PatientVisit visit = new PatientVisit();
        visit.setVisitId(10L);
        visit.setStatus("completed"); // Not ongoing

        when(patientVisitRepository.findById(10L)).thenReturn(Optional.of(visit));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            patientVisitService.cancelVisit(10L);
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Only ongoing consultations can be cancelled", ex.getReason());
    }
}
