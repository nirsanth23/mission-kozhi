package com.hms.Backend.nurse.service;

import com.hms.Backend.nurse.model.NurseInpatientVisit;
import com.hms.Backend.nurse.repository.NurseInpatientVisitRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Extended tests for NurseInpatientVisitService covering:
 *  - deleteVisit(): existing visit → deletes and triggers billing
 *  - deleteVisit(): non-existent → does nothing
 *  - getVisitCount(): delegates to repository countByPatientId
 *  - saveVisit(): triggers billing recalculate for non-null patientId
 *  - saveVisit(): null patientId does NOT trigger billing
 */
@ExtendWith(MockitoExtension.class)
class NurseInpatientVisitServiceExtendedTest {

    @InjectMocks
    private NurseInpatientVisitService visitService;

    @Mock private NurseInpatientVisitRepository visitRepository;
    @Mock private NurseInpatientBillingService billingService;

    private NurseInpatientVisit buildVisit(Long id, String patientId) {
        NurseInpatientVisit v = new NurseInpatientVisit();
        v.setId(id);
        v.setPatientId(patientId);
        v.setNurseId("NRS-001");
        return v;
    }

    // ─── deleteVisit ──────────────────────────────────────────────────────────

    @Test
    void testDeleteVisit_Existing_DeletesAndRecalculatesBilling() {
        NurseInpatientVisit visit = buildVisit(1L, "PAT-001");
        when(visitRepository.findById(1L)).thenReturn(Optional.of(visit));
        doNothing().when(visitRepository).deleteById(1L);
        doNothing().when(billingService).recalculateInpatientBilling("PAT-001");

        assertDoesNotThrow(() -> visitService.deleteVisit(1L));

        verify(visitRepository, times(1)).deleteById(1L);
        verify(billingService, times(1)).recalculateInpatientBilling("PAT-001");
    }

    @Test
    void testDeleteVisit_NonExistent_DoesNothing() {
        when(visitRepository.findById(999L)).thenReturn(Optional.empty());

        assertDoesNotThrow(() -> visitService.deleteVisit(999L));

        verify(visitRepository, never()).deleteById(anyLong());
        verify(billingService, never()).recalculateInpatientBilling(anyString());
    }

    // ─── getVisitCount ────────────────────────────────────────────────────────

    @Test
    void testGetVisitCount_ReturnsRepositoryCount() {
        when(visitRepository.countByPatientId("PAT-002")).thenReturn(5L);

        long count = visitService.getVisitCount("PAT-002");
        assertEquals(5L, count);
    }

    @Test
    void testGetVisitCount_ZeroWhenNoVisits() {
        when(visitRepository.countByPatientId("PAT-003")).thenReturn(0L);

        long count = visitService.getVisitCount("PAT-003");
        assertEquals(0L, count);
    }

    // ─── saveVisit ────────────────────────────────────────────────────────────

    @Test
    void testSaveVisit_WithPatientId_TriggersBillingRecalculate() {
        NurseInpatientVisit visit = buildVisit(null, "PAT-004");
        when(visitRepository.save(any(NurseInpatientVisit.class))).thenReturn(visit);
        doNothing().when(billingService).recalculateInpatientBilling("PAT-004");

        visitService.saveVisit(visit);

        verify(billingService, times(1)).recalculateInpatientBilling("PAT-004");
    }

    @Test
    void testSaveVisit_NullPatientId_DoesNotTriggerBilling() {
        NurseInpatientVisit visit = buildVisit(null, null);
        when(visitRepository.save(any(NurseInpatientVisit.class))).thenReturn(visit);

        visitService.saveVisit(visit);

        verify(billingService, never()).recalculateInpatientBilling(anyString());
    }

    @Test
    void testSaveVisit_ReturnsSavedVisit() {
        NurseInpatientVisit visit = buildVisit(null, "PAT-005");
        NurseInpatientVisit saved = buildVisit(50L, "PAT-005");
        when(visitRepository.save(visit)).thenReturn(saved);
        doNothing().when(billingService).recalculateInpatientBilling("PAT-005");

        NurseInpatientVisit result = visitService.saveVisit(visit);

        assertEquals(50L, result.getId());
    }

    // ─── getVisitsByPatientId / getVisitsByNurseId ────────────────────────────

    @Test
    void testGetVisitsByPatientId_DelegatesToRepository() {
        NurseInpatientVisit v = buildVisit(1L, "PAT-006");
        when(visitRepository.findByPatientIdOrderByVisitDateTimeDesc("PAT-006")).thenReturn(List.of(v));

        List<NurseInpatientVisit> result = visitService.getVisitsByPatientId("PAT-006");

        assertEquals(1, result.size());
        assertEquals("PAT-006", result.get(0).getPatientId());
    }

    @Test
    void testGetVisitsByNurseId_DelegatesToRepository() {
        NurseInpatientVisit v = buildVisit(2L, "PAT-007");
        when(visitRepository.findByNurseIdOrderByVisitDateTimeDesc("NRS-001")).thenReturn(List.of(v));

        List<NurseInpatientVisit> result = visitService.getVisitsByNurseId("NRS-001");

        assertEquals(1, result.size());
    }
}
