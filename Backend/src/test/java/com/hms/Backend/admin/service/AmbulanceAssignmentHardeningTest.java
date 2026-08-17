package com.hms.Backend.admin.service;

import com.hms.Backend.admin.model.AmbulanceBooking;
import com.hms.Backend.admin.model.AmbulanceDriver;
import com.hms.Backend.admin.model.AmbulanceDriverShift;
import com.hms.Backend.admin.model.AmbulanceVehicle;
import com.hms.Backend.admin.repository.AmbulanceBookingRepository;
import com.hms.Backend.admin.repository.AmbulanceDriverRepository;
import com.hms.Backend.admin.repository.AmbulanceDriverShiftRepository;
import com.hms.Backend.admin.repository.AmbulanceVehicleRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AmbulanceAssignmentHardeningTest {

    @Mock
    private AmbulanceVehicleRepository vehicleRepository;

    @Mock
    private AmbulanceDriverRepository driverRepository;

    @Mock
    private AmbulanceDriverShiftRepository shiftRepository;

    @Mock
    private AmbulanceBookingRepository bookingRepository;

    @InjectMocks
    private AmbulanceService ambulanceService;

    private AmbulanceBooking booking;
    private AmbulanceVehicle vehicle;
    private AmbulanceDriver driver;
    private AmbulanceDriverShift shift;

    @BeforeEach
    void setUp() {
        booking = new AmbulanceBooking();
        booking.setId(1L);
        booking.setStatus("Requested");
        booking.setBookingTime(LocalDateTime.now().plusHours(1));

        vehicle = new AmbulanceVehicle();
        vehicle.setId(10L);
        vehicle.setStatus("Active");
        vehicle.setFitnessCertExpiry(LocalDate.now().plusDays(10));
        vehicle.setInsuranceExpiry(LocalDate.now().plusDays(10));

        driver = new AmbulanceDriver();
        driver.setId(20L);
        driver.setStatus("Active");
        driver.setLicenseExpiry(LocalDate.now().plusDays(10));

        shift = new AmbulanceDriverShift();
        shift.setDriverId(20L);
        shift.setShiftDate(LocalDate.now());
        shift.setStartTime(LocalTime.MIN);
        shift.setEndTime(LocalTime.MAX);
        shift.setStatus("Scheduled");
    }

    @Test
    void cannot_set_assigned_without_driver_and_vehicle() {
        // Handled in Controller, but at Service level, finding non-existent driver/vehicle throws IllegalArgumentException
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        when(vehicleRepository.findById(10L)).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> {
            ambulanceService.assignBooking(1L, 10L, 20L);
        });
    }

    @Test
    void terminal_booking_cannot_be_assigned() {
        booking.setStatus("Cancelled");
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            ambulanceService.assignBooking(1L, 10L, 20L);
        });
        assertTrue(ex.getMessage().contains("Cannot assign booking in a terminal state"));
    }

    @Test
    void expired_driver_rejected() {
        driver.setLicenseExpiry(LocalDate.now().minusDays(1)); // Expired
        
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        when(vehicleRepository.findById(10L)).thenReturn(Optional.of(vehicle));
        when(driverRepository.findById(20L)).thenReturn(Optional.of(driver));

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            ambulanceService.assignBooking(1L, 10L, 20L);
        });
        assertEquals("DRIVER_LICENSE_EXPIRED", ex.getMessage());
    }

    @Test
    void expired_vehicle_documents_rejected() {
        vehicle.setInsuranceExpiry(LocalDate.now().minusDays(1)); // Expired
        
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        when(vehicleRepository.findById(10L)).thenReturn(Optional.of(vehicle));
        when(driverRepository.findById(20L)).thenReturn(Optional.of(driver));

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            ambulanceService.assignBooking(1L, 10L, 20L);
        });
        assertEquals("VEHICLE_INSURANCE_EXPIRED", ex.getMessage());
    }

    @Test
    void off_shift_driver_rejected() {
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        when(vehicleRepository.findById(10L)).thenReturn(Optional.of(vehicle));
        when(driverRepository.findById(20L)).thenReturn(Optional.of(driver));
        // Return empty shift list
        when(shiftRepository.findByDriverIdAndShiftDate(any(), any())).thenReturn(Collections.emptyList());

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            ambulanceService.assignBooking(1L, 10L, 20L);
        });
        assertEquals("DRIVER_NOT_ON_SHIFT", ex.getMessage());
    }

    @Test
    void proper_assignment_succeeds() {
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        when(vehicleRepository.findById(10L)).thenReturn(Optional.of(vehicle));
        when(driverRepository.findById(20L)).thenReturn(Optional.of(driver));
        when(shiftRepository.findByDriverIdAndShiftDate(any(), any())).thenReturn(Collections.singletonList(shift));
        when(bookingRepository.findAll()).thenReturn(Collections.emptyList());
        when(bookingRepository.save(any())).thenReturn(booking);

        AmbulanceBooking assigned = ambulanceService.assignBooking(1L, 10L, 20L);
        
        assertEquals("Assigned", assigned.getStatus());
        assertEquals(10L, assigned.getVehicleId());
        assertEquals(20L, assigned.getDriverId());
    }

    @Test
    void invalid_status_transition_rejected() {
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking)); // Currently "Requested"

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            ambulanceService.updateBookingStatus(1L, "Completed"); // Cannot skip to Completed
        });
        assertTrue(ex.getMessage().contains("Invalid status transition"));
    }
}
