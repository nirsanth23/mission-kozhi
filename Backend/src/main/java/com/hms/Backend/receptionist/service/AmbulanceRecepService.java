package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.AmbulanceRecep;
import com.hms.Backend.receptionist.repository.AmbulanceRecepRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class AmbulanceRecepService {

    @Autowired
    private AmbulanceRecepRepository ambulanceRecepRepository;

    public AmbulanceRecep createBooking(AmbulanceRecep booking) {
        // Generate AMB1, AMB2...
        Long maxId = ambulanceRecepRepository.findMaxId();
        String nextBookingId = "AMB" + (maxId + 1);
        
        booking.setBookingId(nextBookingId);
        booking.setStatus("Requested");
        booking.setBookingTime(LocalDateTime.now());
        
        return ambulanceRecepRepository.save(booking);
    }

    public List<AmbulanceRecep> getAllBookings() {
        List<AmbulanceRecep> bookings = ambulanceRecepRepository.findAll();
        // Sort by booking time descending (newest first)
        bookings.sort((b1, b2) -> b2.getBookingTime().compareTo(b1.getBookingTime()));
        return bookings;
    }
    
    public Optional<AmbulanceRecep> getBookingById(Long id) {
        return ambulanceRecepRepository.findById(id);
    }
}
