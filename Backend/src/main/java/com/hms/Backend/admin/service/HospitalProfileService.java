package com.hms.Backend.admin.service;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hms.Backend.admin.model.HospitalProfile;
import com.hms.Backend.admin.repository.HospitalProfileRepository;

@Service
@ConditionalOnProperty(name = "admin.hospital-profile.enabled", havingValue = "true", matchIfMissing = true)
public class HospitalProfileService {

    private static final Long SINGLETON_PROFILE_ID = 1L;

    private final HospitalProfileRepository hospitalProfileRepository;

    public HospitalProfileService(HospitalProfileRepository hospitalProfileRepository) {
        this.hospitalProfileRepository = hospitalProfileRepository;
    }

    @Transactional(readOnly = true)
    public HospitalProfile getProfile() {
        return hospitalProfileRepository.findById(SINGLETON_PROFILE_ID)
            .orElseGet(this::buildDefaultProfile);
    }

    @Transactional
    public HospitalProfile saveProfile(HospitalProfile payload) {
        HospitalProfile existing = hospitalProfileRepository
            .findById(SINGLETON_PROFILE_ID)
            .orElseGet(() -> {
                HospitalProfile profile = new HospitalProfile();
                profile.setId(SINGLETON_PROFILE_ID);
                return profile;
            });

        existing.setHospitalName(payload.getHospitalName());
        existing.setLicenseNumber(payload.getLicenseNumber());
        existing.setTaxInfo(payload.getTaxInfo());
        existing.setAddress(payload.getAddress());
        existing.setDescription(payload.getDescription());
        existing.setLogoUrl(payload.getLogoUrl());

        return hospitalProfileRepository.save(existing);
    }

    private HospitalProfile buildDefaultProfile() {
        HospitalProfile profile = new HospitalProfile();
        profile.setId(SINGLETON_PROFILE_ID);
        profile.setHospitalName("");
        profile.setLicenseNumber("");
        profile.setTaxInfo("");
        profile.setAddress("");
        profile.setDescription("");
        profile.setLogoUrl(null);
        return profile;
    }
}
