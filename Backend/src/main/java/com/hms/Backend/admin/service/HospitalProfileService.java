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

    @Transactional
    public HospitalProfile getProfile() {
        HospitalProfile profile = hospitalProfileRepository.findById(SINGLETON_PROFILE_ID).orElse(null);
        if (profile == null) {
            profile = buildDefaultProfile();
            return hospitalProfileRepository.save(profile);
        }
        if (profile.getLogoUrl() == null || profile.getLogoUrl().trim().isEmpty()) {
            profile.setLogoUrl(loadDefaultLogoAsBase64());
            profile = hospitalProfileRepository.save(profile);
        }
        return profile;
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
        existing.setPhone(payload.getPhone());
        existing.setEmail(payload.getEmail());
        existing.setWebsite(payload.getWebsite());

        return hospitalProfileRepository.save(existing);
    }

    private String loadDefaultLogoAsBase64() {
        try {
            java.io.File file = new java.io.File("../Frontend/src/assets/healing_nest_logo.png");
            if (!file.exists()) {
                file = new java.io.File("src/main/resources/static/assets/healing_nest_logo-Du7NG_1D.png");
            }
            if (!file.exists()) {
                file = new java.io.File("Backend/src/main/resources/static/assets/healing_nest_logo-Du7NG_1D.png");
            }
            if (file.exists()) {
                byte[] fileContent = java.nio.file.Files.readAllBytes(file.toPath());
                String base64 = java.util.Base64.getEncoder().encodeToString(fileContent);
                return "data:image/png;base64," + base64;
            }

            // The paths above are relative to the working directory, so they only resolve when the
            // app is started from the source tree. In a deployed environment (java -jar from
            // /opt/hms) none of them exist and the logo silently disappears. The classpath copy
            // ships inside the jar, so it resolves everywhere.
            org.springframework.core.io.ClassPathResource resource =
                    new org.springframework.core.io.ClassPathResource("static/healing_nest_logo.png");
            if (resource.exists()) {
                try (java.io.InputStream in = resource.getInputStream()) {
                    String base64 = java.util.Base64.getEncoder().encodeToString(in.readAllBytes());
                    return "data:image/png;base64," + base64;
                }
            }
        } catch (Exception e) {
            // Ignore
        }
        return null;
    }

    private HospitalProfile buildDefaultProfile() {
        HospitalProfile profile = new HospitalProfile();
        profile.setId(SINGLETON_PROFILE_ID);
        profile.setHospitalName("HealingNestCare");
        profile.setLicenseNumber("MED-2026-00123");
        profile.setTaxInfo("VAT-123456789");
        profile.setAddress("123 Health Care Ave, Medical District");
        profile.setDescription("Leading healthcare provider offering comprehensive medical services.");
        profile.setPhone("+1-202-555-0123");
        profile.setEmail("support@healingnestcare.com");
        profile.setWebsite("https://healingnestcare.com");
        profile.setLogoUrl(loadDefaultLogoAsBase64());
        return profile;
    }
}
