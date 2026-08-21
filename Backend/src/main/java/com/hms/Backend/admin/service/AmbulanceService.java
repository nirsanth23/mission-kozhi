package com.hms.Backend.admin.service;

import com.hms.Backend.admin.model.AmbulanceBooking;
import com.hms.Backend.admin.model.AmbulanceDriver;
import com.hms.Backend.admin.model.AmbulanceDriverShift;
import com.hms.Backend.admin.model.AmbulanceVehicle;
import com.hms.Backend.admin.repository.AmbulanceBookingRepository;
import com.hms.Backend.admin.repository.AmbulanceDriverRepository;
import com.hms.Backend.admin.repository.AmbulanceDriverShiftRepository;
import com.hms.Backend.admin.repository.AmbulanceVehicleRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.logging.Logger;
import java.util.stream.Collectors;

@Service
public class AmbulanceService {

    private final AmbulanceVehicleRepository vehicleRepository;
    private final AmbulanceDriverRepository driverRepository;
    private final AmbulanceDriverShiftRepository shiftRepository;
    private final AmbulanceBookingRepository bookingRepository;
    private static final Logger logger = Logger.getLogger(AmbulanceService.class.getName());

    private static final int TRIP_DURATION_HOURS = 2;

    public AmbulanceService(AmbulanceVehicleRepository vehicleRepository,
                            AmbulanceDriverRepository driverRepository,
                            AmbulanceDriverShiftRepository shiftRepository,
                            AmbulanceBookingRepository bookingRepository) {
        this.vehicleRepository = vehicleRepository;
        this.driverRepository = driverRepository;
        this.shiftRepository = shiftRepository;
        this.bookingRepository = bookingRepository;
    }

    // --- Shift Operations & Validation ---

    public AmbulanceDriverShift saveShift(AmbulanceDriverShift shift) {
        validateShiftOverlap(shift);
        return shiftRepository.save(shift);
    }

    public AmbulanceDriverShift updateShift(Long id, AmbulanceDriverShift shiftDetails) {
        AmbulanceDriverShift shift = shiftRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Shift not found with id: " + id));
        shift.setDriverId(shiftDetails.getDriverId());
        shift.setShiftDate(shiftDetails.getShiftDate());
        shift.setStartTime(shiftDetails.getStartTime());
        shift.setEndTime(shiftDetails.getEndTime());
        shift.setStatus(shiftDetails.getStatus());
        validateShiftOverlap(shift);
        return shiftRepository.save(shift);
    }

    private void validateShiftOverlap(AmbulanceDriverShift shift) {
        List<AmbulanceDriverShift> existingShifts = shiftRepository.findByDriverIdAndShiftDate(shift.getDriverId(), shift.getShiftDate());
        for (AmbulanceDriverShift existing : existingShifts) {
            if (Objects.equals(existing.getId(), shift.getId())) {
                continue;
            }
            if ("Cancelled".equalsIgnoreCase(existing.getStatus())) {
                continue;
            }
            // Check if shift overlaps: newStart < existingEnd && newEnd > existingStart
            if (shift.getStartTime().isBefore(existing.getEndTime()) && shift.getEndTime().isAfter(existing.getStartTime())) {
                throw new IllegalStateException("Shift overlaps with an existing shift: " + existing.getStartTime() + " - " + existing.getEndTime());
            }
        }
    }

    // --- Availability Checks ---

    public List<AmbulanceVehicle> getAvailableVehicles(LocalDate date, LocalTime startTime, LocalTime endTime) {
        LocalDateTime queryStart = LocalDateTime.of(date, startTime);
        LocalDateTime queryEnd = LocalDateTime.of(date, endTime);

        List<AmbulanceVehicle> activeVehicles = vehicleRepository.findByStatus("Active");
        List<AmbulanceBooking> activeBookings = bookingRepository.findAll().stream()
                .filter(b -> !"Completed".equalsIgnoreCase(b.getStatus()) && !"Cancelled".equalsIgnoreCase(b.getStatus()))
                .filter(b -> b.getVehicleId() != null)
                .collect(Collectors.toList());

        List<AmbulanceVehicle> available = new ArrayList<>();
        for (AmbulanceVehicle vehicle : activeVehicles) {
            boolean hasOverlap = false;
            for (AmbulanceBooking booking : activeBookings) {
                if (Objects.equals(booking.getVehicleId(), vehicle.getId())) {
                    LocalDateTime bStart = booking.getScheduledTime() != null ? booking.getScheduledTime() : booking.getBookingTime();
                    LocalDateTime bEnd = bStart.plusHours(TRIP_DURATION_HOURS);
                    if (bStart.isBefore(queryEnd) && bEnd.isAfter(queryStart)) {
                        hasOverlap = true;
                        break;
                    }
                }
            }
            if (!hasOverlap) {
                available.add(vehicle);
            }
        }
        return available;
    }

    public List<AmbulanceDriver> getAvailableDrivers(LocalDate date, LocalTime startTime, LocalTime endTime) {
        LocalDateTime queryStart = LocalDateTime.of(date, startTime);
        LocalDateTime queryEnd = LocalDateTime.of(date, endTime);

        // Find active drivers (case-insensitive)
        List<AmbulanceDriver> activeDrivers = driverRepository.findAll().stream()
                .filter(d -> "Active".equalsIgnoreCase(d.getStatus()))
                .collect(Collectors.toList());

        // Find shifts covering the current dispatch time (startTime)
        List<AmbulanceDriverShift> shifts = shiftRepository.findByShiftDate(date).stream()
                .filter(s -> !"Cancelled".equalsIgnoreCase(s.getStatus()))
                .filter(s -> !s.getStartTime().isAfter(startTime) && !s.getEndTime().isBefore(startTime))
                .collect(Collectors.toList());

        // Drivers who are on-shift
        List<Long> onShiftDriverIds = shifts.stream().map(AmbulanceDriverShift::getDriverId).collect(Collectors.toList());

        List<AmbulanceDriver> driversOnShift = activeDrivers.stream()
                .filter(d -> onShiftDriverIds.contains(d.getId()))
                .collect(Collectors.toList());

        // Check active bookings overlap
        List<AmbulanceBooking> activeBookings = bookingRepository.findAll().stream()
                .filter(b -> !"Completed".equalsIgnoreCase(b.getStatus()) && !"Cancelled".equalsIgnoreCase(b.getStatus()))
                .filter(b -> b.getDriverId() != null)
                .collect(Collectors.toList());

        List<AmbulanceDriver> available = new ArrayList<>();
        for (AmbulanceDriver driver : driversOnShift) {
            boolean hasOverlap = false;
            for (AmbulanceBooking booking : activeBookings) {
                if (Objects.equals(booking.getDriverId(), driver.getId())) {
                    LocalDateTime bStart = booking.getScheduledTime() != null ? booking.getScheduledTime() : booking.getBookingTime();
                    LocalDateTime bEnd = bStart.plusHours(TRIP_DURATION_HOURS);
                    if (bStart.isBefore(queryEnd) && bEnd.isAfter(queryStart)) {
                        hasOverlap = true;
                        break;
                    }
                }
            }
            if (!hasOverlap) {
                available.add(driver);
            }
        }
        return available;
    }

    // --- Booking Assign & Validation ---

    public AmbulanceBooking assignBooking(Long id, Long vehicleId, Long driverId) {
        AmbulanceBooking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found with id: " + id));

        if ("Completed".equalsIgnoreCase(booking.getStatus()) || "Cancelled".equalsIgnoreCase(booking.getStatus())) {
            throw new IllegalStateException("Cannot assign booking in a terminal state (" + booking.getStatus() + ")");
        }
        if (!"Requested".equalsIgnoreCase(booking.getStatus())) {
            throw new IllegalStateException("Booking must be in Requested state to be assigned");
        }

        AmbulanceVehicle vehicle = vehicleRepository.findById(vehicleId)
                .orElseThrow(() -> new IllegalArgumentException("Vehicle not found with id: " + vehicleId));

        AmbulanceDriver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new IllegalArgumentException("Driver not found with id: " + driverId));

        // 1. Vehicle status must be Active
        if (!"Active".equalsIgnoreCase(vehicle.getStatus())) {
            throw new IllegalStateException("Vehicle is not active (status: " + vehicle.getStatus() + ")");
        }

        // 2. Driver status must be Active
        if (!"Active".equalsIgnoreCase(driver.getStatus())) {
            throw new IllegalStateException("Driver is not active (status: " + driver.getStatus() + ")");
        }
        
        // Expiry checks
        LocalDate today = LocalDate.now();
        if (driver.getLicenseExpiry() != null && driver.getLicenseExpiry().isBefore(today)) {
            throw new IllegalStateException("DRIVER_LICENSE_EXPIRED");
        }
        if (vehicle.getFitnessCertExpiry() != null && vehicle.getFitnessCertExpiry().isBefore(today)) {
            throw new IllegalStateException("VEHICLE_FITNESS_EXPIRED");
        }
        if (vehicle.getInsuranceExpiry() != null && vehicle.getInsuranceExpiry().isBefore(today)) {
            throw new IllegalStateException("VEHICLE_INSURANCE_EXPIRED");
        }

        LocalDateTime bookingStart = booking.getScheduledTime() != null ? booking.getScheduledTime() : booking.getBookingTime();
        LocalDate bDate = bookingStart.toLocalDate();
        LocalTime bTime = bookingStart.toLocalTime();

        // 3. Driver must be on shift covering booking time
        List<AmbulanceDriverShift> driverShifts = shiftRepository.findByDriverIdAndShiftDate(driverId, bDate);
        boolean onShift = false;
        for (AmbulanceDriverShift shift : driverShifts) {
            if ("Cancelled".equalsIgnoreCase(shift.getStatus())) {
                continue;
            }
            if (!shift.getStartTime().isAfter(bTime) && !shift.getEndTime().isBefore(bTime)) {
                onShift = true;
                break;
            }
        }
        if (!onShift) {
            throw new IllegalStateException("DRIVER_NOT_ON_SHIFT");
        }

        // 4. Overlap checks for vehicle and driver
        LocalDateTime queryEnd = bookingStart.plusHours(TRIP_DURATION_HOURS);
        List<AmbulanceBooking> activeBookings = bookingRepository.findAll().stream()
                .filter(b -> !Objects.equals(b.getId(), id))
                .filter(b -> !"Completed".equalsIgnoreCase(b.getStatus()) && !"Cancelled".equalsIgnoreCase(b.getStatus()))
                .collect(Collectors.toList());

        for (AmbulanceBooking active : activeBookings) {
            LocalDateTime activeStart = active.getScheduledTime() != null ? active.getScheduledTime() : active.getBookingTime();
            LocalDateTime activeEnd = activeStart.plusHours(TRIP_DURATION_HOURS);

            boolean timeOverlap = bookingStart.isBefore(activeEnd) && queryEnd.isAfter(activeStart);
            if (timeOverlap) {
                if (Objects.equals(active.getVehicleId(), vehicleId)) {
                    throw new IllegalStateException("Vehicle is already assigned to another active booking in this time window");
                }
                if (Objects.equals(active.getDriverId(), driverId)) {
                    throw new IllegalStateException("Driver is already assigned to another active booking in this time window");
                }
            }
        }

        String previousStatus = booking.getStatus();
        booking.setVehicleId(vehicleId);
        booking.setDriverId(driverId);
        booking.setStatus("Assigned");
        
        logger.info(String.format("AUDIT: Booking %d assigned. State: %s -> %s. Driver: %d, Vehicle: %d. Timestamp: %s",
                booking.getId(), previousStatus, booking.getStatus(), driverId, vehicleId, LocalDateTime.now()));

        return bookingRepository.save(booking);
    }

    public AmbulanceBooking updateBookingStatus(Long id, String targetStatus) {
        AmbulanceBooking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found with id: " + id));

        String current = booking.getStatus();
        if ("Completed".equalsIgnoreCase(current) || "Cancelled".equalsIgnoreCase(current)) {
            throw new IllegalStateException("Cannot transition from a terminal state (" + current + ")");
        }

        if ("Cancelled".equalsIgnoreCase(targetStatus)) {
            booking.setStatus("Cancelled");
            logger.info(String.format("AUDIT: Booking %d cancelled. Timestamp: %s", booking.getId(), LocalDateTime.now()));
            return bookingRepository.save(booking);
        }

        // Sequential status check
        boolean isValid = false;
        if ("Requested".equalsIgnoreCase(current) && ("Assigned".equalsIgnoreCase(targetStatus) || "Dispatched".equalsIgnoreCase(targetStatus))) isValid = true;
        else if ("Assigned".equalsIgnoreCase(current) && "Dispatched".equalsIgnoreCase(targetStatus)) isValid = true;
        else if ("Dispatched".equalsIgnoreCase(current) && ("On the Way".equalsIgnoreCase(targetStatus) || "Arrived".equalsIgnoreCase(targetStatus))) isValid = true;
        else if ("On the Way".equalsIgnoreCase(current) && "Arrived".equalsIgnoreCase(targetStatus)) isValid = true;
        else if ("Arrived".equalsIgnoreCase(current) && "Completed".equalsIgnoreCase(targetStatus)) isValid = true;

        if (!isValid) {
            throw new IllegalStateException("Invalid status transition from " + current + " to " + targetStatus);
        }

        booking.setStatus(targetStatus);
        logger.info(String.format("AUDIT: Booking %d status changed: %s -> %s. Timestamp: %s", 
                booking.getId(), current, targetStatus, LocalDateTime.now()));
        return bookingRepository.save(booking);
    }
}
