package com.hms.Backend.admin.controller;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.HospitalProfile;
import com.hms.Backend.admin.service.HospitalProfileService;

@RestController
@RequestMapping("/api/admin/settings/hospital-profile")
@CrossOrigin(originPatterns = "http://localhost:*")
@ConditionalOnProperty(name = "admin.hospital-profile.enabled", havingValue = "true", matchIfMissing = true)
public class HospitalProfileController {

    private final HospitalProfileService hospitalProfileService;

    public HospitalProfileController(HospitalProfileService hospitalProfileService) {
        this.hospitalProfileService = hospitalProfileService;
    }

    @GetMapping
    public HospitalProfile getHospitalProfile() {
        return hospitalProfileService.getProfile();
    }

    @PutMapping
    public HospitalProfile saveHospitalProfile(@RequestBody HospitalProfile hospitalProfile) {
        return hospitalProfileService.saveProfile(hospitalProfile);
    }
}
