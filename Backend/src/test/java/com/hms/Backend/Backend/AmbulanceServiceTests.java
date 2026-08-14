package com.hms.Backend.Backend;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.hms.Backend.admin.model.AmbulanceDriverShift;
import com.hms.Backend.admin.repository.AmbulanceBookingRepository;
import com.hms.Backend.admin.repository.AmbulanceDriverRepository;
import com.hms.Backend.admin.repository.AmbulanceDriverShiftRepository;
import com.hms.Backend.admin.repository.AmbulanceVehicleRepository;
import com.hms.Backend.admin.service.AmbulanceService;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@ExtendWith(MockitoExtension.class)
class AmbulanceServiceTests {

    @InjectMocks
    private AmbulanceService service;

    @Mock
    private AmbulanceVehicleRepository vehicleRepository;

    @Mock
    private AmbulanceDriverRepository driverRepository;

    @Mock
    private AmbulanceDriverShiftRepository shiftRepository;

    @Mock
    private AmbulanceBookingRepository bookingRepository;

    @Test
    void testSaveShiftFailsOnOverlap() {
        AmbulanceDriverShift existingShift = new AmbulanceDriverShift();
        existingShift.setId(1L);
        existingShift.setDriverId(101L);
        existingShift.setShiftDate(LocalDate.of(2026, 8, 15));
        existingShift.setStartTime(LocalTime.of(8, 0));
        existingShift.setEndTime(LocalTime.of(16, 0));

        AmbulanceDriverShift overlappingShift = new AmbulanceDriverShift();
        overlappingShift.setId(2L);
        overlappingShift.setDriverId(101L);
        overlappingShift.setShiftDate(LocalDate.of(2026, 8, 15));
        overlappingShift.setStartTime(LocalTime.of(12, 0));
        overlappingShift.setEndTime(LocalTime.of(20, 0));

        List<AmbulanceDriverShift> existingShifts = new ArrayList<>();
        existingShifts.add(existingShift);

        when(shiftRepository.findByDriverIdAndShiftDate(101L, LocalDate.of(2026, 8, 15)))
                .thenReturn(existingShifts);

        assertThrows(IllegalStateException.class, () -> {
            service.saveShift(overlappingShift);
        });
    }

    @Test
    void testSaveShiftSucceedsWhenNoOverlap() {
        AmbulanceDriverShift existingShift = new AmbulanceDriverShift();
        existingShift.setId(1L);
        existingShift.setDriverId(101L);
        existingShift.setShiftDate(LocalDate.of(2026, 8, 15));
        existingShift.setStartTime(LocalTime.of(8, 0));
        existingShift.setEndTime(LocalTime.of(16, 0));

        AmbulanceDriverShift shiftNoOverlap = new AmbulanceDriverShift();
        shiftNoOverlap.setId(3L);
        shiftNoOverlap.setDriverId(101L);
        shiftNoOverlap.setShiftDate(LocalDate.of(2026, 8, 15));
        shiftNoOverlap.setStartTime(LocalTime.of(16, 0));
        shiftNoOverlap.setEndTime(LocalTime.of(23, 0));

        List<AmbulanceDriverShift> existingShifts = new ArrayList<>();
        existingShifts.add(existingShift);

        when(shiftRepository.findByDriverIdAndShiftDate(101L, LocalDate.of(2026, 8, 15)))
                .thenReturn(existingShifts);
        when(shiftRepository.save(any(AmbulanceDriverShift.class))).thenReturn(shiftNoOverlap);

        AmbulanceDriverShift result = service.saveShift(shiftNoOverlap);
        assertNotNull(result);
        verify(shiftRepository, times(1)).save(shiftNoOverlap);
    }
}
