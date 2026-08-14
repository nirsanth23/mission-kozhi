package com.hms.Backend.receptionist.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.receptionist.model.Emergency;
import com.hms.Backend.receptionist.repository.EmergencyRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class EmergencyServiceTest {

    @InjectMocks
    private EmergencyService emergencyService;

    @Mock private EmergencyRepository emergencyRepository;
    @Mock private BedRepository bedRepository;

    @Test
    void testCreateEmergency_WithBed() {
        Emergency emergency = new Emergency();
        emergency.setPatientName("John Doe");
        emergency.setDoctorName("Dr. House");
        emergency.setBedNumber("B-12");

        Bed bed = new Bed();
        bed.setWardUnit("Trauma Unit");
        bed.setBedNumber(12);
        bed.setStatus("Available");

        when(emergencyRepository.save(emergency)).thenReturn(emergency);
        when(bedRepository.findByWardUnitAndBedNumber("Trauma Unit", 12)).thenReturn(Optional.of(bed));

        Emergency result = emergencyService.createEmergency(emergency);

        assertNotNull(result);
        assertEquals("Occupied", bed.getStatus());
        assertEquals("John Doe", bed.getPatientName());
        assertEquals("Dr. House", bed.getDoctorName());

        verify(emergencyRepository, times(1)).save(emergency);
        verify(bedRepository, times(1)).save(bed);
    }

    @Test
    void testUpdateEmergency_Success() {
        Emergency existing = new Emergency();
        existing.setId(10L);
        existing.setPatientName("John Doe");

        Emergency details = new Emergency();
        details.setPatientName("Johnny");
        details.setBedNumber("B-03");
        details.setDoctorName("Dr. Strange");

        Bed bed = new Bed();
        bed.setWardUnit("Trauma Unit");
        bed.setBedNumber(3);
        bed.setStatus("Available");

        when(emergencyRepository.findById(10L)).thenReturn(Optional.of(existing));
        when(emergencyRepository.save(existing)).thenReturn(existing);
        when(bedRepository.findByWardUnitAndBedNumber("Trauma Unit", 3)).thenReturn(Optional.of(bed));

        Emergency result = emergencyService.updateEmergency(10L, details);

        assertNotNull(result);
        assertEquals("Johnny", existing.getPatientName());
        assertEquals("Dr. Strange", existing.getDoctorName());
        assertEquals("Occupied", bed.getStatus());
        assertEquals("Johnny", bed.getPatientName());

        verify(emergencyRepository, times(1)).save(existing);
        verify(bedRepository, times(1)).save(bed);
    }

    @Test
    void testUpdateEmergency_NotFound_ThrowsException() {
        Emergency details = new Emergency();

        when(emergencyRepository.findById(99L)).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            emergencyService.updateEmergency(99L, details);
        });

        assertEquals("Emergency record not found with id 99", ex.getMessage());
    }

    @Test
    void testDeleteEmergency_Success() {
        Emergency emergency = new Emergency();
        emergency.setId(10L);
        emergency.setBedNumber("B-05");

        Bed bed = new Bed();
        bed.setWardUnit("Trauma Unit");
        bed.setBedNumber(5);
        bed.setStatus("Occupied");
        bed.setPatientName("John Doe");

        when(emergencyRepository.findById(10L)).thenReturn(Optional.of(emergency));
        when(bedRepository.findByWardUnitAndBedNumber("Trauma Unit", 5)).thenReturn(Optional.of(bed));

        emergencyService.deleteEmergency(10L);

        assertEquals("Available", bed.getStatus());
        assertNull(bed.getPatientName());
        assertNull(bed.getDoctorName());

        verify(bedRepository, times(1)).save(bed);
        verify(emergencyRepository, times(1)).deleteById(10L);
    }

    @Test
    void testDeleteEmergency_NotFound_ThrowsException() {
        when(emergencyRepository.findById(99L)).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            emergencyService.deleteEmergency(99L);
        });

        assertEquals("Emergency record not found with id 99", ex.getMessage());
    }
}
