package com.hms.Backend.receptionist.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.receptionist.model.AmbulanceRecep;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.AmbulanceRecepRepository;
import com.hms.Backend.receptionist.repository.InpatientRepository;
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
public class InpatientAndAmbulanceRecepTest {

    @InjectMocks
    private InpatientService inpatientService;
    @InjectMocks
    private AmbulanceRecepService ambulanceRecepService;

    @Mock
    private InpatientRepository inpatientRepository;
    @Mock
    private BedRepository bedRepository;
    @Mock
    private PatientCleanupService patientCleanupService;
    @Mock
    private InpatientBillingService inpatientBillingService;
    @Mock
    private AmbulanceRecepRepository ambulanceRecepRepository;

    @Test
    void testSaveInpatient_OccupiesBed() {
        Inpatient inpatient = new Inpatient();
        inpatient.setPatientName("John Doe");
        inpatient.setWard("WARD_A");
        inpatient.setRoom("5"); // room is parsed as bed number

        Bed bed = new Bed();
        bed.setWardUnit("WARD_A");
        bed.setBedNumber(5);
        bed.setStatus("Available");

        when(inpatientRepository.save(inpatient)).thenReturn(inpatient);
        when(bedRepository.findByWardUnitAndBedNumber("WARD_A", 5)).thenReturn(Optional.of(bed));

        Inpatient result = inpatientService.saveInpatient(inpatient);

        assertNotNull(result);
        assertEquals("Occupied", bed.getStatus());
        assertEquals("John Doe", bed.getPatientName());
        verify(bedRepository, times(1)).save(bed);
    }

    @Test
    void testUpdateInpatient_TransferFreesOldBedAndOccupiesNewBed() {
        Inpatient existing = new Inpatient();
        existing.setId(10L);
        existing.setPatientName("John Doe");
        existing.setWard("WARD_A");
        existing.setRoom("5");

        Inpatient details = new Inpatient();
        details.setPatientName("John Doe");
        details.setWard("WARD_B");
        details.setRoom("12");

        Bed oldBed = new Bed();
        oldBed.setWardUnit("WARD_A");
        oldBed.setBedNumber(5);
        oldBed.setStatus("Occupied");

        Bed newBed = new Bed();
        newBed.setWardUnit("WARD_B");
        newBed.setBedNumber(12);
        newBed.setStatus("Available");

        when(inpatientRepository.findById(10L)).thenReturn(Optional.of(existing));
        when(inpatientRepository.save(existing)).thenReturn(existing);
        when(bedRepository.findByWardUnitAndBedNumber("WARD_A", 5)).thenReturn(Optional.of(oldBed));
        when(bedRepository.findByWardUnitAndBedNumber("WARD_B", 12)).thenReturn(Optional.of(newBed));

        Inpatient result = inpatientService.updateInpatient(10L, details);

        assertNotNull(result);
        assertEquals("Available", oldBed.getStatus());
        assertNull(oldBed.getPatientName());
        assertEquals("Occupied", newBed.getStatus());
        assertEquals("John Doe", newBed.getPatientName());

        verify(bedRepository, times(1)).save(oldBed);
        verify(bedRepository, times(1)).save(newBed);
    }

    @Test
    void testDischargeInpatient_FreesBedAndGeneratesBilling() {
        // Since inpatientBillingService is lazy, we manually resolve mocks on
        // inpatientService
        InpatientService service = new InpatientService();
        java.lang.reflect.Field repoField = getField(InpatientService.class, "inpatientRepository");
        java.lang.reflect.Field bedField = getField(InpatientService.class, "bedRepository");
        java.lang.reflect.Field billingField = getField(InpatientService.class, "inpatientBillingService");

        try {
            repoField.setAccessible(true);
            repoField.set(service, inpatientRepository);
            bedField.setAccessible(true);
            bedField.set(service, bedRepository);
            billingField.setAccessible(true);
            billingField.set(service, inpatientBillingService);
        } catch (Exception e) {
            fail(e);
        }

        Inpatient inpatient = new Inpatient();
        inpatient.setId(10L);
        inpatient.setPatientName("John Doe");
        inpatient.setWard("WARD_A");
        inpatient.setRoom("5");
        inpatient.setStatus("ADMITTED");

        Bed bed = new Bed();
        bed.setWardUnit("WARD_A");
        bed.setBedNumber(5);
        bed.setStatus("Occupied");

        when(inpatientRepository.findById(10L)).thenReturn(Optional.of(inpatient));
        when(bedRepository.findByWardUnitAndBedNumber("WARD_A", 5)).thenReturn(Optional.of(bed));
        when(inpatientRepository.save(inpatient)).thenReturn(inpatient);

        Inpatient result = service.dischargeInpatient(10L);

        assertNotNull(result);
        assertEquals("DISCHARGED", result.getStatus());
        assertEquals("Available", bed.getStatus());
        verify(inpatientBillingService, times(1)).createBillingRecord(inpatient);
    }

    @Test
    void testAmbulanceRecepService_CreateBooking_Sequencing() {
        AmbulanceRecep booking = new AmbulanceRecep();
        booking.setPatientName("Alice");

        when(ambulanceRecepRepository.findMaxId()).thenReturn(14L);
        when(ambulanceRecepRepository.save(booking)).thenAnswer(inv -> inv.getArgument(0));

        AmbulanceRecep result = ambulanceRecepService.createBooking(booking);

        assertNotNull(result);
        assertEquals("AMB15", result.getBookingId());
        assertEquals("Requested", result.getStatus());
        assertNotNull(result.getBookingTime());
    }

    private java.lang.reflect.Field getField(Class<?> clazz, String fieldName) {
        try {
            return clazz.getDeclaredField(fieldName);
        } catch (NoSuchFieldException e) {
            throw new RuntimeException(e);
        }
    }
}
