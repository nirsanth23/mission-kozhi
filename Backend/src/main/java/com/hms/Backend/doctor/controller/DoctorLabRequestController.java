package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.dto.CreateLabRequestDto;
import com.hms.Backend.doctor.dto.LabRequestResponseDto;
import com.hms.Backend.doctor.service.DoctorLabRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/doctor/lab-requests")
@RequiredArgsConstructor
public class DoctorLabRequestController {

    private final DoctorLabRequestService requestService;

    @PostMapping
    public ResponseEntity<LabRequestResponseDto> createLabRequest(@Valid @RequestBody CreateLabRequestDto dto) {
        return ResponseEntity.ok(requestService.createLabRequest(dto));
    }

    @GetMapping
    public ResponseEntity<List<LabRequestResponseDto>> getDoctorRequests() {
        return ResponseEntity.ok(requestService.getDoctorRequests());
    }

    @GetMapping("/{id}")
    public ResponseEntity<LabRequestResponseDto> getRequestById(@PathVariable Long id) {
        return ResponseEntity.ok(requestService.getRequestById(id));
    }
}
