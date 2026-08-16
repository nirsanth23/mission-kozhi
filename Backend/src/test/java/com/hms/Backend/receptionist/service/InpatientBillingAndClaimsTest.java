package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.InpatientBilling;
import com.hms.Backend.receptionist.model.InsuranceClaim;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.InpatientBillingRepository;
import com.hms.Backend.receptionist.repository.InsuranceClaimRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class InpatientBillingAndClaimsTest {

    @InjectMocks private InpatientBillingService inpatientBillingService;
    @InjectMocks private InsuranceClaimService insuranceClaimService;

    @Mock private InpatientBillingRepository inpatientBillingRepository;
    @Mock private InsuranceClaimRepository insuranceClaimRepository;
    @Mock private PatientRegistrationService patientRegistrationService;

    @Test
    void testProcessPayment_Success() {
        InpatientBilling billing = new InpatientBilling();
        billing.setInvoiceId("INV001");
        billing.setStatus("Pending");
        billing.setTotalAmount(BigDecimal.valueOf(500));

        when(inpatientBillingRepository.findByInvoiceId("INV001")).thenReturn(Optional.of(billing));
        when(inpatientBillingRepository.save(billing)).thenAnswer(inv -> inv.getArgument(0));

        InpatientBilling result = inpatientBillingService.processPayment("INV001", "Cash");

        assertNotNull(result);
        assertEquals("Paid", result.getStatus());
        assertEquals("Cash", result.getPaymentMethod());
        verify(inpatientBillingRepository, times(1)).save(billing);
    }

    @Test
    void testProcessPayment_InsurancePending_Success() {
        InpatientBilling billing = new InpatientBilling();
        billing.setInvoiceId("INV001");
        billing.setStatus("Insurance Pending");

        when(inpatientBillingRepository.findByInvoiceId("INV001")).thenReturn(Optional.of(billing));
        when(inpatientBillingRepository.save(billing)).thenAnswer(inv -> inv.getArgument(0));

        InpatientBilling result = inpatientBillingService.processPayment("INV001", "Cash");

        assertNotNull(result);
        assertEquals("Paid", result.getStatus());
        assertEquals("Cash", result.getPaymentMethod());
        verify(inpatientBillingRepository, times(1)).save(billing);
    }

    @Test
    void testUseInsuranceForBilling_Success() {
        InpatientBilling billing = new InpatientBilling();
        billing.setInvoiceId("INV001");
        billing.setPatientId("P100");
        billing.setStatus("Pending");
        billing.setTotalAmount(BigDecimal.valueOf(500));

        when(inpatientBillingRepository.findByInvoiceId("INV001")).thenReturn(Optional.of(billing));
        when(inpatientBillingRepository.save(billing)).thenAnswer(inv -> inv.getArgument(0));

        InpatientBilling result = inpatientBillingService.useInsuranceForBilling("INV001");

        assertNotNull(result);
        assertEquals("Paid", result.getStatus());
        assertEquals("Insurance", result.getPaymentMethod());
        verify(inpatientBillingRepository, times(1)).save(billing);
    }

    @Test
    void testSyncInsuranceUpdate_Rejected() {
        InpatientBilling billing = new InpatientBilling();
        billing.setInvoiceId("INV001");
        billing.setTotalAmount(BigDecimal.valueOf(1000));
        billing.setStatus("Insurance Pending");

        when(inpatientBillingRepository.findByInvoiceId("INV001")).thenReturn(Optional.of(billing));

        inpatientBillingService.syncInsuranceUpdate("INV001", BigDecimal.ZERO, BigDecimal.valueOf(1000), "Rejected");

        assertEquals("Pending", billing.getStatus());
    }

    @Test
    void testSyncInsuranceUpdate_ApprovedFully() {
        InpatientBilling billing = new InpatientBilling();
        billing.setInvoiceId("INV001");
        billing.setTotalAmount(BigDecimal.valueOf(1000));
        billing.setStatus("Insurance Pending");

        when(inpatientBillingRepository.findByInvoiceId("INV001")).thenReturn(Optional.of(billing));

        inpatientBillingService.syncInsuranceUpdate("INV001", BigDecimal.valueOf(1000), BigDecimal.ZERO, "Approved");

        assertEquals("Paid", billing.getStatus());
    }

    @Test
    void testUpdateClaim_Success() {
        InsuranceClaimService service = new InsuranceClaimService();
        java.lang.reflect.Field repoField = getField(InsuranceClaimService.class, "insuranceClaimRepository");
        java.lang.reflect.Field billingServiceField = getField(InsuranceClaimService.class, "inpatientBillingService");

        InpatientBillingService spyBillingService = spy(inpatientBillingService);

        try {
            repoField.setAccessible(true);
            repoField.set(service, insuranceClaimRepository);
            billingServiceField.setAccessible(true);
            billingServiceField.set(service, spyBillingService);
        } catch (Exception e) {
            fail(e);
        }

        InsuranceClaim claim = new InsuranceClaim();
        claim.setClaimId("CLM001");
        claim.setInvoiceId("INV001");
        claim.setTotalBill(BigDecimal.valueOf(500));
        claim.setClaimStatus("Pending");

        when(insuranceClaimRepository.findByClaimId("CLM001")).thenReturn(Optional.of(claim));
        when(insuranceClaimRepository.save(claim)).thenAnswer(inv -> inv.getArgument(0));

        InsuranceClaim result = service.updateClaim("CLM001", "Approved", BigDecimal.valueOf(400));

        assertNotNull(result);
        assertEquals("Approved", result.getClaimStatus());
        assertEquals(BigDecimal.valueOf(400), result.getApprovedAmount());
        assertEquals(BigDecimal.valueOf(100), result.getRemainingBalance());

        verify(spyBillingService, times(1)).syncInsuranceUpdate("INV001", BigDecimal.valueOf(400), BigDecimal.valueOf(100), "Approved");
    }

    @Test
    void testUpdateClaim_ClaimNotFound_ThrowsException() {
        when(insuranceClaimRepository.findByClaimId("CLM999")).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            insuranceClaimService.updateClaim("CLM999", "Approved", BigDecimal.TEN);
        });

        assertEquals("Claim not found", ex.getMessage());
    }

    private java.lang.reflect.Field getField(Class<?> clazz, String fieldName) {
        try {
            return clazz.getDeclaredField(fieldName);
        } catch (NoSuchFieldException e) {
            throw new RuntimeException(e);
        }
    }
}
