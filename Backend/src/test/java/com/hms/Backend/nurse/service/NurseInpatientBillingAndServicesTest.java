package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.AdminServiceNursePricing;
import com.hms.Backend.admin.repository.AdminServiceNursePricingRepository;
import com.hms.Backend.nurse.model.NurseExtraService;
import com.hms.Backend.nurse.model.NurseInpatientVisit;
import com.hms.Backend.nurse.repository.NurseExtraServiceRepository;
import com.hms.Backend.nurse.repository.NurseInpatientVisitRepository;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class NurseInpatientBillingAndServicesTest {

    @InjectMocks private NurseInpatientVisitService visitService;
    @InjectMocks private NurseExtraServiceService extraServiceService;
    @Mock private NurseInpatientBillingService billingService;

    @Mock private NurseInpatientVisitRepository visitRepository;
    @Mock private NurseExtraServiceRepository extraServiceRepository;
    @Mock private InpatientRepository inpatientRepository;
    @Mock private AdminServiceNursePricingRepository pricingRepository;

    @Test
    void testRecalculateInpatientBilling_Success() {
        // Setup mocks for billingService dependencies manually because we are unit-testing its integration
        // (we set them using mockito injectors, but since they are shared, we mock them explicitly)
        com.hms.Backend.nurse.service.NurseInpatientBillingService standaloneBillingService = new com.hms.Backend.nurse.service.NurseInpatientBillingService();
        
        // Use reflection or inject manually to associate the mocks
        java.lang.reflect.Field visitRepoField = getField(com.hms.Backend.nurse.service.NurseInpatientBillingService.class, "visitRepository");
        java.lang.reflect.Field serviceRepoField = getField(com.hms.Backend.nurse.service.NurseInpatientBillingService.class, "serviceRepository");
        java.lang.reflect.Field inpatientRepoField = getField(com.hms.Backend.nurse.service.NurseInpatientBillingService.class, "inpatientRepository");
        
        try {
            visitRepoField.setAccessible(true);
            visitRepoField.set(standaloneBillingService, visitRepository);
            serviceRepoField.setAccessible(true);
            serviceRepoField.set(standaloneBillingService, extraServiceRepository);
            inpatientRepoField.setAccessible(true);
            inpatientRepoField.set(standaloneBillingService, inpatientRepository);
        } catch (Exception e) {
            fail(e);
        }

        String patientId = "P100";
        
        NurseInpatientVisit visit1 = new NurseInpatientVisit();
        visit1.setFee(BigDecimal.valueOf(150.00));

        NurseExtraService service1 = new NurseExtraService();
        service1.setTotalPrice(BigDecimal.valueOf(250.00));
        service1.setStatus("Completed");

        Inpatient inpatient = new Inpatient();
        inpatient.setPatientId(patientId);
        inpatient.setStatus("ADMITTED");

        when(visitRepository.findByPatientIdOrderByVisitDateTimeDesc(patientId)).thenReturn(Collections.singletonList(visit1));
        when(extraServiceRepository.findByPatientIdAndStatus(patientId, "Completed")).thenReturn(Collections.singletonList(service1));
        when(inpatientRepository.findFirstByPatientIdAndStatusOrderByCreatedAtDesc(patientId, "ADMITTED")).thenReturn(Optional.of(inpatient));

        standaloneBillingService.recalculateInpatientBilling(patientId);

        assertEquals(BigDecimal.valueOf(400.00), inpatient.getTotalAmount());
        verify(inpatientRepository, times(1)).save(inpatient);
    }

    @Test
    void testRecalculateInpatientBilling_NullPatientId_DoesNothing() {
        com.hms.Backend.nurse.service.NurseInpatientBillingService standaloneBillingService = new com.hms.Backend.nurse.service.NurseInpatientBillingService();
        standaloneBillingService.recalculateInpatientBilling(null);
        verifyNoInteractions(inpatientRepository);
    }

    @Test
    void testNurseExtraServiceService_SaveService_CalculatesTotalAndRecalculatesBilling() {
        com.hms.Backend.nurse.service.NurseExtraServiceService standaloneExtraService = new com.hms.Backend.nurse.service.NurseExtraServiceService();
        
        java.lang.reflect.Field serviceRepoField = getField(com.hms.Backend.nurse.service.NurseExtraServiceService.class, "serviceRepository");
        java.lang.reflect.Field pricingRepoField = getField(com.hms.Backend.nurse.service.NurseExtraServiceService.class, "pricingRepository");
        java.lang.reflect.Field billingServiceField = getField(com.hms.Backend.nurse.service.NurseExtraServiceService.class, "billingService");
        
        try {
            serviceRepoField.setAccessible(true);
            serviceRepoField.set(standaloneExtraService, extraServiceRepository);
            pricingRepoField.setAccessible(true);
            pricingRepoField.set(standaloneExtraService, pricingRepository);
            billingServiceField.setAccessible(true);
            billingServiceField.set(standaloneExtraService, billingService);
        } catch (Exception e) {
            fail(e);
        }

        NurseExtraService service = new NurseExtraService();
        service.setServiceType("Nebulization");
        service.setQuantity(2);
        service.setPatientId("P100");
        service.setPatientType("INPATIENT");

        AdminServiceNursePricing pricing = new AdminServiceNursePricing();
        pricing.setItemName("Nebulization");
        pricing.setCharge(BigDecimal.valueOf(50.00));
        pricing.setStatus("Active");

        when(pricingRepository.findAll()).thenReturn(Collections.singletonList(pricing));
        when(extraServiceRepository.save(service)).thenAnswer(inv -> inv.getArgument(0));

        NurseExtraService result = standaloneExtraService.saveService(service);

        assertNotNull(result);
        assertEquals(BigDecimal.valueOf(50.00), result.getUnitPrice());
        assertEquals(BigDecimal.valueOf(100.00), result.getTotalPrice());
        verify(billingService, times(1)).recalculateInpatientBilling("P100");
    }

    @Test
    void testNurseInpatientVisitService_SaveVisit_TriggersRecalculate() {
        com.hms.Backend.nurse.service.NurseInpatientVisitService standaloneVisitService = new com.hms.Backend.nurse.service.NurseInpatientVisitService();
        
        java.lang.reflect.Field visitRepoField = getField(com.hms.Backend.nurse.service.NurseInpatientVisitService.class, "visitRepository");
        java.lang.reflect.Field billingServiceField = getField(com.hms.Backend.nurse.service.NurseInpatientVisitService.class, "billingService");
        
        try {
            visitRepoField.setAccessible(true);
            visitRepoField.set(standaloneVisitService, visitRepository);
            billingServiceField.setAccessible(true);
            billingServiceField.set(standaloneVisitService, billingService);
        } catch (Exception e) {
            fail(e);
        }

        NurseInpatientVisit visit = new NurseInpatientVisit();
        visit.setPatientId("P100");

        when(visitRepository.save(visit)).thenReturn(visit);

        NurseInpatientVisit result = standaloneVisitService.saveVisit(visit);

        assertNotNull(result);
        verify(billingService, times(1)).recalculateInpatientBilling("P100");
    }

    private java.lang.reflect.Field getField(Class<?> clazz, String fieldName) {
        try {
            return clazz.getDeclaredField(fieldName);
        } catch (NoSuchFieldException e) {
            throw new RuntimeException(e);
        }
    }
}
