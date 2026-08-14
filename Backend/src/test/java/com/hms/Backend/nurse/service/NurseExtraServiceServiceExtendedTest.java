package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.AdminServiceNursePricing;
import com.hms.Backend.admin.repository.AdminServiceNursePricingRepository;
import com.hms.Backend.nurse.model.NurseExtraService;
import com.hms.Backend.nurse.repository.NurseExtraServiceRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Extended tests for NurseExtraServiceService covering:
 *  - saveService(): total price calculation (qty × unit price)
 *  - saveService(): auto-lookup unit price from admin pricing table
 *  - saveService(): OUTPATIENT does NOT trigger billing recalculate
 *  - saveService(): INPATIENT triggers billing recalculate
 *  - deleteService(): existing → deletes and triggers billing
 *  - deleteService(): non-existent → does nothing (no error)
 */
@ExtendWith(MockitoExtension.class)
@org.mockito.junit.jupiter.MockitoSettings(strictness = org.mockito.quality.Strictness.LENIENT)
class NurseExtraServiceServiceExtendedTest {

    @InjectMocks
    private NurseExtraServiceService extraServiceService;

    @Mock private NurseExtraServiceRepository serviceRepository;
    @Mock private AdminServiceNursePricingRepository pricingRepository;
    @Mock private NurseInpatientBillingService billingService;

    private NurseExtraService buildService(String type, Integer qty, BigDecimal unitPrice, String patientType) {
        NurseExtraService s = new NurseExtraService();
        s.setServiceType(type);
        s.setQuantity(qty);
        s.setUnitPrice(unitPrice);
        s.setPatientId("PAT-001");
        s.setNurseId("NRS-001");
        s.setPatientType(patientType);
        return s;
    }

    // ─── saveService — total price calculation ────────────────────────────────

    @Test
    void testSaveService_CalculatesTotalPrice_Qty2UnitPrice50() {
        NurseExtraService input = buildService("Wound Dressing", 2, new BigDecimal("50.00"), "INPATIENT");
        when(serviceRepository.save(any(NurseExtraService.class))).thenAnswer(inv -> inv.getArgument(0));
        doNothing().when(billingService).recalculateInpatientBilling(anyString());

        NurseExtraService result = extraServiceService.saveService(input);

        assertEquals(new BigDecimal("100.00"), result.getTotalPrice()); // 2 × 50
    }

    @Test
    void testSaveService_DefaultQtyOneWhenNull() {
        NurseExtraService input = buildService("IV Drip", (Integer) null, new BigDecimal("75.00"), "INPATIENT");
        when(serviceRepository.save(any(NurseExtraService.class))).thenAnswer(inv -> inv.getArgument(0));
        doNothing().when(billingService).recalculateInpatientBilling(anyString());

        NurseExtraService result = extraServiceService.saveService(input);

        assertEquals(new BigDecimal("75.00"), result.getTotalPrice()); // 1 × 75
    }

    @Test
    void testSaveService_NullUnitPrice_DefaultsToZeroTotal() {
        NurseExtraService input = buildService("Unknown", 3, null, "INPATIENT");
        when(pricingRepository.findAll()).thenReturn(Collections.emptyList()); // no pricing found
        when(serviceRepository.save(any(NurseExtraService.class))).thenAnswer(inv -> inv.getArgument(0));
        doNothing().when(billingService).recalculateInpatientBilling(anyString());

        NurseExtraService result = extraServiceService.saveService(input);

        assertEquals(BigDecimal.ZERO, result.getTotalPrice());
    }

    // ─── saveService — auto-pricing lookup ────────────────────────────────────

    @Test
    void testSaveService_AutoLooksUpUnitPriceFromAdminPricing() {
        NurseExtraService input = buildService("Oxygen Therapy", 1, BigDecimal.ZERO, "INPATIENT");

        AdminServiceNursePricing pricing = new AdminServiceNursePricing();
        pricing.setItemName("Oxygen Therapy");
        pricing.setCharge(new BigDecimal("120.00"));
        pricing.setStatus("Active");

        when(pricingRepository.findAll()).thenReturn(List.of(pricing));
        when(serviceRepository.save(any(NurseExtraService.class))).thenAnswer(inv -> inv.getArgument(0));
        doNothing().when(billingService).recalculateInpatientBilling(anyString());

        NurseExtraService result = extraServiceService.saveService(input);

        assertEquals(new BigDecimal("120.00"), result.getUnitPrice());
        assertEquals(new BigDecimal("120.00"), result.getTotalPrice()); // 1 × 120
    }

    @Test
    void testSaveService_InactivePricingIgnored_UnitPriceStaysZero() {
        NurseExtraService input = buildService("Physiotherapy", 1, BigDecimal.ZERO, "INPATIENT");

        AdminServiceNursePricing inactivePricing = new AdminServiceNursePricing();
        inactivePricing.setItemName("Physiotherapy");
        inactivePricing.setCharge(new BigDecimal("200.00"));
        inactivePricing.setStatus("Inactive"); // must NOT be used

        when(pricingRepository.findAll()).thenReturn(List.of(inactivePricing));
        when(serviceRepository.save(any(NurseExtraService.class))).thenAnswer(inv -> inv.getArgument(0));
        doNothing().when(billingService).recalculateInpatientBilling(anyString());

        NurseExtraService result = extraServiceService.saveService(input);

        assertEquals(BigDecimal.ZERO, result.getUnitPrice()); // inactive → not applied
    }

    // ─── saveService — billing recalculate trigger ────────────────────────────

    @Test
    void testSaveService_Inpatient_TriggersBillingRecalculate() {
        NurseExtraService input = buildService("Bed Fee", 1, new BigDecimal("30.00"), "INPATIENT");
        when(serviceRepository.save(any(NurseExtraService.class))).thenAnswer(inv -> inv.getArgument(0));

        extraServiceService.saveService(input);

        verify(billingService, times(1)).recalculateInpatientBilling("PAT-001");
    }

    @Test
    void testSaveService_Outpatient_DoesNotTriggerBillingRecalculate() {
        NurseExtraService input = buildService("Consultation", 1, new BigDecimal("50.00"), "OUTPATIENT");
        when(serviceRepository.save(any(NurseExtraService.class))).thenAnswer(inv -> inv.getArgument(0));

        extraServiceService.saveService(input);

        verify(billingService, never()).recalculateInpatientBilling(anyString());
    }

    @Test
    void testSaveService_NullPatientType_DefaultsToInpatientBehavior() {
        NurseExtraService input = buildService("Dressing", 1, new BigDecimal("20.00"), null);
        when(serviceRepository.save(any(NurseExtraService.class))).thenAnswer(inv -> inv.getArgument(0));

        extraServiceService.saveService(input);

        // null patientType treated as INPATIENT
        verify(billingService, times(1)).recalculateInpatientBilling("PAT-001");
    }

    // ─── deleteService ────────────────────────────────────────────────────────

    @Test
    void testDeleteService_Existing_DeletesAndRecalculatesBilling() {
        NurseExtraService existing = buildService("ECG", 1, new BigDecimal("40.00"), "INPATIENT");
        existing.setId(1L);
        // manually set id via direct field
        when(serviceRepository.findById(1L)).thenReturn(Optional.of(existing));
        doNothing().when(serviceRepository).deleteById(1L);
        doNothing().when(billingService).recalculateInpatientBilling("PAT-001");

        assertDoesNotThrow(() -> extraServiceService.deleteService(1L));

        verify(serviceRepository, times(1)).deleteById(1L);
        verify(billingService, times(1)).recalculateInpatientBilling("PAT-001");
    }

    @Test
    void testDeleteService_NonExistent_DoesNothing() {
        when(serviceRepository.findById(999L)).thenReturn(Optional.empty());

        assertDoesNotThrow(() -> extraServiceService.deleteService(999L));

        verify(serviceRepository, never()).deleteById(anyLong());
        verify(billingService, never()).recalculateInpatientBilling(anyString());
    }

    @Test
    void testDeleteService_OutpatientType_DoesNotRecalculateBilling() {
        NurseExtraService existing = buildService("OPD Service", 1, new BigDecimal("25.00"), "OUTPATIENT");
        existing.setId(2L);
        when(serviceRepository.findById(2L)).thenReturn(Optional.of(existing));
        doNothing().when(serviceRepository).deleteById(2L);

        extraServiceService.deleteService(2L);

        verify(serviceRepository, times(1)).deleteById(2L);
        verify(billingService, never()).recalculateInpatientBilling(anyString());
    }
}
