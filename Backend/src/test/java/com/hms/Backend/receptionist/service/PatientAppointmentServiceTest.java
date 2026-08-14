package com.hms.Backend.receptionist.service;

import com.hms.Backend.admin.model.AdminDoctorFeeConfig;
import com.hms.Backend.admin.model.AdminServiceOtherPricing;
import com.hms.Backend.receptionist.model.ConsultationBilling;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.ConsultationBillingRepository;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import com.hms.Backend.admin.repository.AdminDoctorFeeConfigRepository;
import com.hms.Backend.admin.repository.AdminServiceOtherPricingRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.admin.repository.AdminDoctorSlotOverrideRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class PatientAppointmentServiceTest {

    @Spy
    @InjectMocks
    private PatientAppointmentService patientAppointmentService;

    @Mock private PatientAppointmentRepository appointmentRepository;
    @Mock private ConsultationBillingRepository billingRepository;
    @Mock private AdminDoctorFeeConfigRepository configRepository;
    @Mock private DoctorRepository doctorRepository;
    @Mock private AdminDoctorSlotOverrideRepository overrideRepository;
    @Mock private AdminServiceOtherPricingRepository otherPricingRepository;

    @Test
    void testGetNextAppointmentId_Empty_ReturnsAPI1() {
        when(appointmentRepository.findLastAppointmentByNumericId()).thenReturn(Optional.empty());
        String id = patientAppointmentService.getNextAppointmentId();
        assertEquals("API1", id);
    }

    @Test
    void testGetNextAppointmentId_Increment() {
        PatientAppointment appt = new PatientAppointment();
        appt.setAppointmentId("API99");
        when(appointmentRepository.findLastAppointmentByNumericId()).thenReturn(Optional.of(appt));
        String id = patientAppointmentService.getNextAppointmentId();
        assertEquals("API100", id);
    }

    @Test
    void testGenerateNextInvoiceId_Increment() {
        ConsultationBilling billing = new ConsultationBilling();
        billing.setInvoiceId("INV49");
        when(billingRepository.findFirstByOrderByIdDesc()).thenReturn(Optional.of(billing));
        String invoiceId = patientAppointmentService.generateNextInvoiceId();
        assertEquals("INV50", invoiceId);
    }

    @Test
    void testSaveAppointment_Success() {
        PatientAppointment appt = new PatientAppointment();
        appt.setDoctorName("Dr. Smith");
        appt.setAppointmentDate("2026-08-20");
        appt.setAppointmentTime("10:00 AM");

        doReturn(3).when(patientAppointmentService).getRemainingSlots("Dr. Smith", "2026-08-20", "10:00 AM");
        when(appointmentRepository.findLastAppointmentByNumericId()).thenReturn(Optional.empty());
        when(appointmentRepository.findMaxQueueNumber("Dr. Smith", "2026-08-20", "10:00 AM")).thenReturn(5);
        when(appointmentRepository.save(any(PatientAppointment.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PatientAppointment result = patientAppointmentService.saveAppointment(appt);

        assertNotNull(result);
        assertEquals("API1", result.getAppointmentId());
        assertEquals(6, result.getQueueNumber());
        verify(appointmentRepository, times(1)).save(appt);
    }

    @Test
    void testSaveAppointment_NoSlots_ThrowsException() {
        PatientAppointment appt = new PatientAppointment();
        appt.setDoctorName("Dr. Smith");
        appt.setAppointmentDate("2026-08-20");
        appt.setAppointmentTime("10:00 AM");

        doReturn(0).when(patientAppointmentService).getRemainingSlots("Dr. Smith", "2026-08-20", "10:00 AM");
        when(appointmentRepository.findLastAppointmentByNumericId()).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            patientAppointmentService.saveAppointment(appt);
        });

        assertEquals("No slots available for this time!", ex.getMessage());
        verify(appointmentRepository, never()).save(any(PatientAppointment.class));
    }

    @Test
    void testCheckInPatient_WithExistingBilling() {
        PatientAppointment appt = new PatientAppointment();
        appt.setAppointmentId("API1");
        appt.setStatus("Scheduled");

        ConsultationBilling billing = new ConsultationBilling();
        billing.setAppointmentId("API1");
        billing.setStatus("Pending");
        billing.setMethod("-");

        when(appointmentRepository.findById("API1")).thenReturn(Optional.of(appt));
        when(appointmentRepository.save(any(PatientAppointment.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(billingRepository.findByAppointmentId("API1")).thenReturn(Optional.of(billing));

        PatientAppointment result = patientAppointmentService.checkInPatient("API1", "Card");

        assertNotNull(result);
        assertEquals("Checked In", result.getStatus());
        assertEquals("Paid", billing.getStatus());
        assertEquals("Card", billing.getMethod());
        verify(billingRepository, times(1)).save(billing);
    }

    @Test
    void testCheckInPatient_CreateNewBilling() {
        PatientAppointment appt = new PatientAppointment();
        appt.setAppointmentId("API1");
        appt.setPatientName("Alice");
        appt.setDoctorName("Dr. House");
        appt.setConsultationType("First Consultation");
        appt.setStatus("Scheduled");

        AdminDoctorFeeConfig feeConfig = new AdminDoctorFeeConfig();
        feeConfig.setDoctorName("Dr. House");
        feeConfig.setConsultationFee(BigDecimal.valueOf(2000.0));

        AdminServiceOtherPricing otherPricing = new AdminServiceOtherPricing();
        otherPricing.setItemName("Hospital Fee");
        otherPricing.setCharge(BigDecimal.valueOf(250.0));

        when(appointmentRepository.findById("API1")).thenReturn(Optional.of(appt));
        when(appointmentRepository.save(any(PatientAppointment.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(billingRepository.findByAppointmentId("API1")).thenReturn(Optional.empty());
        when(billingRepository.findFirstByOrderByIdDesc()).thenReturn(Optional.empty());
        when(configRepository.findFirstByDoctorNameIgnoreCase("House")).thenReturn(Optional.of(feeConfig));
        when(otherPricingRepository.findAll()).thenReturn(List.of(otherPricing));

        PatientAppointment result = patientAppointmentService.checkInPatient("API1", "Cash");

        assertNotNull(result);
        assertEquals("Checked In", result.getStatus());
        verify(billingRepository, times(1)).save(argThat(b -> 
            "INV1".equals(b.getInvoiceId()) &&
            "Paid".equals(b.getStatus()) &&
            "Cash".equals(b.getMethod()) &&
            b.getAmount() == 2250.0
        ));
    }

    @Test
    void testGetFeesForAppointment() {
        PatientAppointment appt = new PatientAppointment();
        appt.setAppointmentId("API1");
        appt.setDoctorName("Dr. House");
        appt.setConsultationType("Follow-up");

        AdminDoctorFeeConfig feeConfig = new AdminDoctorFeeConfig();
        feeConfig.setDoctorName("Dr. House");
        feeConfig.setFollowUpFee(BigDecimal.valueOf(1000.0));

        AdminServiceOtherPricing otherPricing = new AdminServiceOtherPricing();
        otherPricing.setItemName("Hospital Fee");
        otherPricing.setCharge(BigDecimal.valueOf(200.0));

        when(appointmentRepository.findById("API1")).thenReturn(Optional.of(appt));
        when(configRepository.findFirstByDoctorNameIgnoreCase("House")).thenReturn(Optional.of(feeConfig));
        when(otherPricingRepository.findAll()).thenReturn(List.of(otherPricing));

        Map<String, Double> fees = patientAppointmentService.getFeesForAppointment("API1");

        assertNotNull(fees);
        assertEquals(1000.0, fees.get("doctorFee"));
        assertEquals(200.0, fees.get("hospitalFee"));
        assertEquals(1200.0, fees.get("total"));
    }

    @Test
    void testUpdateStatus_ConfirmedCreatesBilling() {
        PatientAppointment appt = new PatientAppointment();
        appt.setAppointmentId("API1");
        appt.setPatientName("Alice");
        appt.setDoctorName("Dr. House");

        when(appointmentRepository.findById("API1")).thenReturn(Optional.of(appt));
        when(appointmentRepository.save(any(PatientAppointment.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(billingRepository.findByAppointmentId("API1")).thenReturn(Optional.empty());
        when(billingRepository.findFirstByOrderByIdDesc()).thenReturn(Optional.empty());

        PatientAppointment result = patientAppointmentService.updateStatus("API1", "Confirmed");

        assertNotNull(result);
        assertEquals("Confirmed", result.getStatus());
        verify(billingRepository, times(1)).save(argThat(b -> 
            "Pending".equals(b.getStatus()) &&
            "-".equals(b.getMethod())
        ));
    }

    @Test
    void testUpdateStatus_CancelledDeletesPendingBilling() {
        PatientAppointment appt = new PatientAppointment();
        appt.setAppointmentId("API1");

        ConsultationBilling billing = new ConsultationBilling();
        billing.setAppointmentId("API1");
        billing.setStatus("Pending");

        when(appointmentRepository.findById("API1")).thenReturn(Optional.of(appt));
        when(appointmentRepository.save(any(PatientAppointment.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(billingRepository.findByAppointmentId("API1")).thenReturn(Optional.of(billing));

        PatientAppointment result = patientAppointmentService.updateStatus("API1", "Cancelled");

        assertNotNull(result);
        assertEquals("Cancelled", result.getStatus());
        verify(billingRepository, times(1)).delete(billing);
    }

    @Test
    void testDeleteAppointment() {
        patientAppointmentService.deleteAppointment("API1");

        verify(appointmentRepository, times(1)).deleteById("API1");
        verify(billingRepository, times(1)).deleteByAppointmentId("API1");
    }
}
