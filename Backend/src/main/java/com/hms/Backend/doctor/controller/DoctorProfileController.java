package com.hms.Backend.doctor.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.doctor.dto.DoctorProfileDto;
import com.hms.Backend.doctor.service.DoctorProfileService;

@RestController
@RequestMapping("/api/doctor/profile")
@CrossOrigin(originPatterns = "http://localhost:*")
public class DoctorProfileController {

    @Autowired
    private DoctorProfileService doctorProfileService;

    /**
     * Get current doctor's profile information
     */
    @GetMapping
    public ResponseEntity<DoctorProfileDto> getCurrentProfile() {
        DoctorProfileDto profile = doctorProfileService.getCurrentDoctorProfile();
        if (profile == null) {
            // Ensure default doctor exists and return
            doctorProfileService.ensureDefaultDoctorExists();
            profile = doctorProfileService.getCurrentDoctorProfile();
        }
        return ResponseEntity.ok(profile);
    }

    /**
     * Get doctor profile by ID
     */
    @GetMapping("/{doctorId}")
    public ResponseEntity<DoctorProfileDto> getDoctorProfile(@PathVariable Long doctorId) {
        DoctorProfileDto profile = doctorProfileService.getDoctorProfile(doctorId);
        if (profile == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(profile);
    }

    /**
     * Update doctor's profile (name, phone, email, etc.)
     * Note: doctorCode cannot be changed as it's the unique identifier
     */
    @PutMapping
    public ResponseEntity<DoctorProfileDto> updateProfile(@RequestBody DoctorProfileDto updatePayload) {
        DoctorProfileDto updatedProfile = doctorProfileService.updateCurrentDoctorProfile(updatePayload);
        return ResponseEntity.ok(updatedProfile);
    }
}
