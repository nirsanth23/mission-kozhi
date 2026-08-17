package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.AmbulanceRecep;
import com.hms.Backend.receptionist.service.AmbulanceRecepService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/receptionist/ambulance")
@CrossOrigin(origins = { "http://localhost:5173", "http://localhost:5174" })
public class AmbulanceRecepController {

    @Autowired
    private AmbulanceRecepService ambulanceRecepService;

    @PostMapping("/book")
    public ResponseEntity<AmbulanceRecep> createBooking(@RequestBody AmbulanceRecep booking) {
        AmbulanceRecep savedBooking = ambulanceRecepService.createBooking(booking);
        return new ResponseEntity<>(savedBooking, HttpStatus.CREATED);
    }

    @GetMapping("/bookings")
    public ResponseEntity<List<AmbulanceRecep>> getAllBookings() {
        List<AmbulanceRecep> bookings = ambulanceRecepService.getAllBookings();
        return new ResponseEntity<>(bookings, HttpStatus.OK);
    }
}
