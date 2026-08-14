package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.OTAvailabilityDTO;
import com.hms.Backend.admin.service.SurgeryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@RestController
@RequestMapping("/api/operation-theatres")
public class OTAvailabilityController {

    private final SurgeryService surgeryService;

    @Autowired
    public OTAvailabilityController(SurgeryService surgeryService) {
        this.surgeryService = surgeryService;
    }

    @GetMapping("/availability")
    public ResponseEntity<List<OTAvailabilityDTO>> getOTAvailability(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime startTime,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime endTime) {
        
        return ResponseEntity.ok(surgeryService.getOTAvailability(date, startTime, endTime));
    }
}