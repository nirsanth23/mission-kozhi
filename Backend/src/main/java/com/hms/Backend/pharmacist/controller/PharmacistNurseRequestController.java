package com.hms.Backend.pharmacist.controller;

import com.hms.Backend.nurse.model.NurseSupplyRequest;
import com.hms.Backend.nurse.repository.NurseSupplyRequestRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pharmacist/supply-requests")
@CrossOrigin
public class PharmacistNurseRequestController {

    @Autowired
    private NurseSupplyRequestRepository requestRepository;

    @GetMapping
    public ResponseEntity<List<NurseSupplyRequest>> getAllRequests() {
        return ResponseEntity.ok(requestRepository.findAllByOrderByRequestedAtDesc());
    }
}
