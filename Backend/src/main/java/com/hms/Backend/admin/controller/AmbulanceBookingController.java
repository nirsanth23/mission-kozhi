package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.AmbulanceBooking;
import com.hms.Backend.admin.repository.AmbulanceBookingRepository;
import com.hms.Backend.admin.service.AmbulanceService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/ambulance/bookings")
@CrossOrigin(origins = { "http://localhost:5173", "http://localhost:5174" })
public class AmbulanceBookingController {

    private final AmbulanceBookingRepository bookingRepository;
    private final AmbulanceService ambulanceService;

    public AmbulanceBookingController(AmbulanceBookingRepository bookingRepository, AmbulanceService ambulanceService) {
        this.bookingRepository = bookingRepository;
        this.ambulanceService = ambulanceService;
    }

    @GetMapping
    public List<AmbulanceBooking> getAllBookings(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        List<AmbulanceBooking> bookings = bookingRepository.findAll();
        if (status != null && !status.trim().isEmpty()) {
            bookings = bookings.stream()
                    .filter(b -> status.equalsIgnoreCase(b.getStatus()))
                    .collect(Collectors.toList());
        }
        if (date != null) {
            bookings = bookings.stream()
                    .filter(b -> {
                        LocalDateTime t = b.getScheduledTime() != null ? b.getScheduledTime() : b.getBookingTime();
                        return t != null && t.toLocalDate().equals(date);
                    })
                    .collect(Collectors.toList());
        }
        // Sort by booking time descending
        bookings.sort((b1, b2) -> b2.getBookingTime().compareTo(b1.getBookingTime()));
        return bookings;
    }

    @GetMapping("/{id}")
    public ResponseEntity<AmbulanceBooking> getBookingById(@PathVariable Long id) {
        return bookingRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<AmbulanceBooking> createBooking(@RequestBody AmbulanceBooking booking) {
        booking.setStatus("Requested");
        if (booking.getBookingTime() == null) {
            booking.setBookingTime(LocalDateTime.now());
        }
        if (booking.getBookingId() == null || booking.getBookingId().trim().isEmpty()) {
            Long maxId = bookingRepository.findMaxId();
            booking.setBookingId("AMB" + (maxId != null ? maxId + 1 : 1));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingRepository.save(booking));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AmbulanceBooking> updateBooking(@PathVariable Long id, @RequestBody AmbulanceBooking bookingDetails) {
        return bookingRepository.findById(id)
                .map(existingBooking -> {
                    if (bookingDetails.getPatientName() != null) existingBooking.setPatientName(bookingDetails.getPatientName());
                    if (bookingDetails.getBookingId() != null) existingBooking.setBookingId(bookingDetails.getBookingId());
                    if (bookingDetails.getContactNumber() != null) existingBooking.setContactNumber(bookingDetails.getContactNumber());
                    if (bookingDetails.getPickupLocation() != null) existingBooking.setPickupLocation(bookingDetails.getPickupLocation());
                    if (bookingDetails.getDestination() != null) existingBooking.setDestination(bookingDetails.getDestination());
                    if (bookingDetails.getEmergencyLevel() != null) existingBooking.setEmergencyLevel(bookingDetails.getEmergencyLevel());
                    if (bookingDetails.getVehicleId() != null) existingBooking.setVehicleId(bookingDetails.getVehicleId());
                    if (bookingDetails.getDriverId() != null) existingBooking.setDriverId(bookingDetails.getDriverId());
                    
                    return ResponseEntity.ok(bookingRepository.save(existingBooking));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/assign")
    public ResponseEntity<?> assignBooking(@PathVariable Long id, @RequestBody Map<String, Long> payload) {
        Long vehicleId = payload.get("vehicleId");
        Long driverId = payload.get("driverId");

        if (vehicleId == null || driverId == null) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "vehicleId and driverId are required");
            return ResponseEntity.badRequest().body(error);
        }

        try {
            AmbulanceBooking booking = ambulanceService.assignBooking(id, vehicleId, driverId);
            return ResponseEntity.ok(booking);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalStateException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
        }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        String targetStatus = payload.get("status");
        if (targetStatus == null || targetStatus.trim().isEmpty()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Status is required");
            return ResponseEntity.badRequest().body(error);
        }

        return bookingRepository.findById(id)
                .map(booking -> {
                    String current = booking.getStatus();
                    if ("Completed".equalsIgnoreCase(current) || "Cancelled".equalsIgnoreCase(current)) {
                        Map<String, String> error = new HashMap<>();
                        error.put("error", "Cannot transition from a terminal state (" + current + ")");
                        return ResponseEntity.badRequest().body(error);
                    }

                    if ("Cancelled".equalsIgnoreCase(targetStatus)) {
                        booking.setStatus("Cancelled");
                        return ResponseEntity.ok((Object) bookingRepository.save(booking));
                    }

                    // Strict sequential status check
                    boolean isValid = false;
                    if ("Requested".equalsIgnoreCase(current) && "Assigned".equalsIgnoreCase(targetStatus)) isValid = true;
                    else if ("Assigned".equalsIgnoreCase(current) && "Dispatched".equalsIgnoreCase(targetStatus)) isValid = true;
                    else if ("Dispatched".equalsIgnoreCase(current) && "On the Way".equalsIgnoreCase(targetStatus)) isValid = true;
                    else if ("On the Way".equalsIgnoreCase(current) && "Arrived".equalsIgnoreCase(targetStatus)) isValid = true;
                    else if ("Arrived".equalsIgnoreCase(current) && "Completed".equalsIgnoreCase(targetStatus)) isValid = true;

                    if (!isValid) {
                        Map<String, String> error = new HashMap<>();
                        error.put("error", "Invalid status transition from " + current + " to " + targetStatus);
                        return ResponseEntity.badRequest().body(error);
                    }

                    booking.setStatus(targetStatus);
                    return ResponseEntity.ok((Object) bookingRepository.save(booking));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<?> cancelBooking(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        String reason = payload.get("cancellationReason");
        return bookingRepository.findById(id)
                .map(booking -> {
                    String current = booking.getStatus();
                    if ("Completed".equalsIgnoreCase(current) || "Cancelled".equalsIgnoreCase(current)) {
                        Map<String, String> error = new HashMap<>();
                        error.put("error", "Cannot cancel booking in a terminal state (" + current + ")");
                        return ResponseEntity.badRequest().body(error);
                    }
                    booking.setStatus("Cancelled");
                    booking.setCancellationReason(reason);
                    return ResponseEntity.ok((Object) bookingRepository.save(booking));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteBooking(@PathVariable Long id) {
        return bookingRepository.findById(id)
                .map(booking -> {
                    String current = booking.getStatus();
                    if (!"Requested".equalsIgnoreCase(current) && !"Cancelled".equalsIgnoreCase(current) && !"Assigned".equalsIgnoreCase(current)) {
                        Map<String, String> error = new HashMap<>();
                        error.put("error", "Only bookings that are Requested, Assigned, or Cancelled can be deleted");
                        return ResponseEntity.badRequest().body(error);
                    }
                    bookingRepository.delete(booking);
                    return ResponseEntity.ok().build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
