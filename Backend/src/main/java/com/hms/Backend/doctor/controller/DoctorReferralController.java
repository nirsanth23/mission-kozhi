package com.hms.Backend.doctor.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.doctor.dto.DoctorReferralCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorReferralDoctorOptionDto;
import com.hms.Backend.doctor.dto.DoctorReferralDto;
import com.hms.Backend.doctor.service.DoctorReferralService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/doctor/referrals")
@RequiredArgsConstructor
public class DoctorReferralController {

    private final DoctorReferralService doctorReferralService;

    @PostMapping
    public ResponseEntity<DoctorReferralDto> createReferral(@RequestBody DoctorReferralCreateRequestDto payload) {
        return ResponseEntity.ok(doctorReferralService.createReferral(payload));
    }

    @GetMapping("/incoming")
    public ResponseEntity<List<DoctorReferralDto>> getIncomingReferrals() {
        return ResponseEntity.ok(doctorReferralService.getIncomingReferrals());
    }

    @GetMapping("/sent")
    public ResponseEntity<List<DoctorReferralDto>> getSentReferrals() {
        return ResponseEntity.ok(doctorReferralService.getSentReferrals());
    }

    @PatchMapping("/{id}/seen")
    public ResponseEntity<DoctorReferralDto> markReferralSeen(@PathVariable Long id) {
        return ResponseEntity.ok(doctorReferralService.markReferralSeen(id));
    }

    @GetMapping("/doctors")
    public ResponseEntity<List<DoctorReferralDoctorOptionDto>> getReferableDoctors(
        @RequestParam(name = "query", required = false) String query
    ) {
        return ResponseEntity.ok(doctorReferralService.getReferableDoctors(query));
    }
}
