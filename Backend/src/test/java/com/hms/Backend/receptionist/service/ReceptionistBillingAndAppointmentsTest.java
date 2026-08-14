package com.hms.Backend.receptionist.service;

import com.hms.Backend.doctor.model.DoctorLabRequest;
import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import com.hms.Backend.doctor.repository.DoctorLabRequestRepository;
import com.hms.Backend.receptionist.model.LabTestPayment;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.model.RescheduleCancel;
import com.hms.Backend.receptionist.repository.LabTestPaymentRepository;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import com.hms.Backend.receptionist.repository.RescheduleCancelRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ReceptionistBillingAndAppointmentsTest {

    @InjectMocks private RescheduleCancelService rescheduleCancelService;
    @InjectMocks private LabTestPaymentService labTestPaymentService;

    @Mock private RescheduleCancelRepository rescheduleCancelRepository;
    @Mock private PatientAppointmentRepository appointmentRepository;
    @Mock private LabTestPaymentRepository labTestPaymentRepository;
    @Mock private DoctorLabRequestRepository requestRepository;

    @Test
    void testRescheduleCancelService_CancelAction() {
        RescheduleCancel log = new RescheduleCancel();
        log.setAppointmentId("APP-100");
        log.setAction("CANCEL");

        PatientAppointment appt = new PatientAppointment();
        appt.setAppointmentId("APP-100");
        appt.setStatus("Scheduled");

        when(rescheduleCancelRepository.save(log)).thenReturn(log);
        when(appointmentRepository.findById("APP-100")).thenReturn(Optional.of(appt));

        RescheduleCancel result = rescheduleCancelService.createLog(log);

        assertNotNull(result);
        assertEquals("Cancelled", appt.getStatus());
        verify(appointmentRepository, times(1)).save(appt);
    }

    @Test
    void testRescheduleCancelService_RescheduleAction() {
        RescheduleCancel log = new RescheduleCancel();
        log.setAppointmentId("APP-100");
        log.setAction("RESCHEDULE");
        log.setNewDate("2026-08-20");
        log.setNewTime("10:00 AM");
        log.setRescheduleNotes("Doctor away");
        log.setNewDoctorName("Dr. House");
        log.setNewDepartment("Neurology");

        PatientAppointment appt = new PatientAppointment();
        appt.setAppointmentId("APP-100");
        appt.setDoctorName("Dr. Watson");
        appt.setAppointmentDate("2026-08-14");
        appt.setAppointmentTime("09:00 AM");
        appt.setStatus("Cancelled");

        when(rescheduleCancelRepository.save(log)).thenReturn(log);
        when(appointmentRepository.findById("APP-100")).thenReturn(Optional.of(appt));
        when(appointmentRepository.findMaxQueueNumber("Dr. House", "2026-08-20", "10:00 AM")).thenReturn(5);

        RescheduleCancel result = rescheduleCancelService.createLog(log);

        assertNotNull(result);
        assertEquals("Scheduled", appt.getStatus());
        assertEquals("2026-08-20", appt.getAppointmentDate());
        assertEquals("10:00 AM", appt.getAppointmentTime());
        assertEquals("Dr. House", appt.getDoctorName());
        assertEquals("Neurology", appt.getDepartment());
        assertEquals("Doctor away", appt.getNotes());
        assertEquals(6, appt.getQueueNumber()); // Max queue + 1

        verify(appointmentRepository, times(1)).save(appt);
    }

    @Test
    void testLabTestPaymentService_CreatePayment_InvoiceIncrement() {
        LabTestPayment lastPayment = new LabTestPayment();
        lastPayment.setInvoiceId("INL15");

        LabTestPayment payment = new LabTestPayment();

        when(labTestPaymentRepository.findTopByOrderByIdDesc()).thenReturn(Optional.of(lastPayment));
        when(labTestPaymentRepository.save(payment)).thenAnswer(inv -> inv.getArgument(0));

        LabTestPayment result = labTestPaymentService.createPayment(payment);

        assertNotNull(result);
        assertEquals("INL16", result.getInvoiceId()); // Correctly incremented
    }

    @Test
    void testLabTestPaymentService_UpdatePayment_PaidStatusUpdatesLabRequest() {
        LabTestPayment existing = new LabTestPayment();
        existing.setId(10L);
        existing.setRequestId(101L);
        existing.setStatus("Pending");

        LabTestPayment details = new LabTestPayment();
        details.setStatus("Paid");

        DoctorLabRequest request = new DoctorLabRequest();
        request.setId(101L);
        request.setStatus("PENDING_PAYMENT");
        
        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setStatus("PENDING_PAYMENT");
        request.setItems(new ArrayList<>(Collections.singletonList(item)));

        when(labTestPaymentRepository.findById(10L)).thenReturn(Optional.of(existing));
        when(requestRepository.findById(101L)).thenReturn(Optional.of(request));
        when(labTestPaymentRepository.save(existing)).thenAnswer(inv -> inv.getArgument(0));

        LabTestPayment result = labTestPaymentService.updatePayment(10L, details);

        assertNotNull(result);
        assertEquals("Paid", existing.getStatus());
        assertEquals("SENT_TO_LAB", request.getStatus());
        assertEquals("SENT_TO_LAB", request.getItems().get(0).getStatus());

        verify(requestRepository, times(1)).save(request);
        verify(labTestPaymentRepository, times(1)).save(existing);
    }
}
