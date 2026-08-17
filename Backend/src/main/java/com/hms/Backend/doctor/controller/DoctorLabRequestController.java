package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.dto.DoctorLabRequestCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorLabTestDto;
import com.hms.Backend.doctor.dto.LabRequestResponseDto;
import com.hms.Backend.doctor.service.DoctorLabRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Provides external API access to order lab tests and view incoming results.
@RestController
@RequestMapping("/api/doctor/lab-requests")
@RequiredArgsConstructor
public class DoctorLabRequestController {

    private final DoctorLabRequestService requestService;

    @PostMapping
    // Sets up and registers a brand new lab request into the database
    public ResponseEntity<LabRequestResponseDto> createLabRequest(@RequestBody DoctorLabRequestCreateRequestDto dto) {
        return ResponseEntity.ok(requestService.createLabRequest(dto));
    }

    @GetMapping
    // Retrieves a complete list of doctor requests from the system
    public ResponseEntity<List<LabRequestResponseDto>> getDoctorRequests() {
        return ResponseEntity.ok(requestService.getDoctorRequests());
    }

    @GetMapping("/{id}")
    // Pulls up the specific details for the requested request by id
    public ResponseEntity<LabRequestResponseDto> getRequestById(@PathVariable Long id) {
        return ResponseEntity.ok(requestService.getRequestById(id));
    }

    @GetMapping("/tests")
    // Retrieves a complete list of available tests from the system
    public ResponseEntity<List<DoctorLabTestDto>> getAvailableTests() {
        return ResponseEntity.ok(requestService.getAvailableTests());
    }

    @GetMapping("/items/{itemId}")
    // Retrieves a specific request item along with its results and PDF url
    public ResponseEntity<com.hms.Backend.doctor.dto.LabRequestItemResponseDto> getRequestItemById(@PathVariable Long itemId) {
        return ResponseEntity.ok(requestService.getRequestItemById(itemId));
    }
}
