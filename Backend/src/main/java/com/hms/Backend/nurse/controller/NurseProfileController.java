package com.hms.Backend.nurse.controller;

import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.nurse.service.NurseProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/nurse/profile")
@RequiredArgsConstructor
public class NurseProfileController {

    private final NurseProfileService nurseProfileService;
    private final com.hms.Backend.login.service.MfaService mfaService;

    @GetMapping
    public Map<String, Object> getProfile() {
        Nurse nurse = nurseProfileService.getCurrentNurse();
        Map<String, Object> profile = new HashMap<>();
        profile.put("id", nurse.getId());
        profile.put("nurseId", nurse.getNurseId());
        profile.put("name", nurse.getName());
        profile.put("email", nurse.getEmail());
        profile.put("profilePic", nurse.getProfilePic());
        profile.put("wardNumber", nurse.getWardNumber());
        profile.put("status", nurse.getStatus());
        profile.put("nic", nurse.getNic());
        profile.put("phone", nurse.getPhone());
        profile.put("dob", nurse.getDob());
        profile.put("nurseType", nurse.getNurseType());
        profile.put("nurseCategory", nurse.getNurseCategory());
        profile.put("departmentName", nurse.getDepartmentName());
        profile.put("mfaEnabled", mfaService.checkMfaRequired(nurse.getNurseId(), "NURSE"));
        return profile;
    }

    @org.springframework.web.bind.annotation.PutMapping
    public org.springframework.http.ResponseEntity<?> updateProfile(@org.springframework.web.bind.annotation.RequestBody Map<String, Object> body) {
        try {
            Nurse updated = nurseProfileService.updateProfile(body);
            Map<String, Object> profile = new HashMap<>();
            profile.put("id", updated.getId());
            profile.put("nurseId", updated.getNurseId());
            profile.put("name", updated.getName());
            profile.put("email", updated.getEmail());
            profile.put("profilePic", updated.getProfilePic());
            profile.put("wardNumber", updated.getWardNumber());
            profile.put("status", updated.getStatus());
            profile.put("nic", updated.getNic());
            profile.put("phone", updated.getPhone());
            profile.put("dob", updated.getDob());
            profile.put("nurseType", updated.getNurseType());
            profile.put("nurseCategory", updated.getNurseCategory());
            profile.put("departmentName", updated.getDepartmentName());
            profile.put("mfaEnabled", mfaService.checkMfaRequired(updated.getNurseId(), "NURSE"));
            return org.springframework.http.ResponseEntity.ok(profile);
        } catch (Exception e) {
            return org.springframework.http.ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
