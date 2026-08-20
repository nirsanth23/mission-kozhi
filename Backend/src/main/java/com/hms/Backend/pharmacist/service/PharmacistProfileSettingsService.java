package com.hms.Backend.pharmacist.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hms.Backend.admin.model.Pharmacist;
import com.hms.Backend.admin.repository.PharmacistRepository;
import com.hms.Backend.pharmacist.dto.PharmacistProfileSettingsDto;

@Service
public class PharmacistProfileSettingsService {

    private final PharmacistRepository pharmacistRepository;
    private final com.hms.Backend.login.service.MfaService mfaService;

    @Autowired
    public PharmacistProfileSettingsService(PharmacistRepository pharmacistRepository, com.hms.Backend.login.service.MfaService mfaService) {
        this.pharmacistRepository = pharmacistRepository;
        this.mfaService = mfaService;
    }

    @Transactional
    public PharmacistProfileSettingsDto getCurrentProfile() {
        Pharmacist pharmacist = resolveCurrentPharmacist();
        if (pharmacist == null) {
            PharmacistProfileSettingsDto fallback = new PharmacistProfileSettingsDto();
            fallback.setFullName("Pharmacist");
            fallback.setEmailAddress("pharmacist@hospital.com");
            fallback.setNotifStockAlerts(true);
            fallback.setNotifPrescriptionQueue(true);
            fallback.setNotifSound(false);
            fallback.setSessionTimeout(30);
            fallback.setTwoFactor(false);
            fallback.setReadNotificationIds("");
            return fallback;
        }
        ensureDefaults(pharmacist);
        return toDto(pharmacist);
    }

    @Transactional
    public PharmacistProfileSettingsDto updateCurrentProfile(PharmacistProfileSettingsDto payload) {
        Pharmacist pharmacist = resolveCurrentPharmacist();
        if (pharmacist == null) {
            return payload;
        }

        if (payload.getFullName() != null && !payload.getFullName().trim().isEmpty()) {
            pharmacist.setName(payload.getFullName().trim());
        }
        if (payload.getPhoneNumber() != null) {
            pharmacist.setPhone(payload.getPhoneNumber().trim());
        }
        if (payload.getEmailAddress() != null) {
            pharmacist.setEmail(payload.getEmailAddress().trim());
        }
        if (payload.getLicenseNumber() != null) {
            pharmacist.setLicenseNumber(payload.getLicenseNumber().trim());
        }
        if (payload.getProfilePicture() != null) {
            pharmacist.setProfilePic(payload.getProfilePicture());
        }

        pharmacist = pharmacistRepository.save(pharmacist);
        ensureDefaults(pharmacist);
        return toDto(pharmacist);
    }

    @Transactional
    public PharmacistProfileSettingsDto updateCurrentPreferences(PharmacistProfileSettingsDto payload) {
        Pharmacist pharmacist = resolveCurrentPharmacist();
        if (pharmacist == null) {
            return payload;
        }

        if (payload.getNotifStockAlerts() != null) {
            pharmacist.setNotifStockAlerts(payload.getNotifStockAlerts());
        }
        if (payload.getNotifPrescriptionQueue() != null) {
            pharmacist.setNotifPrescriptionQueue(payload.getNotifPrescriptionQueue());
        }
        if (payload.getNotifSound() != null) {
            pharmacist.setNotifSound(payload.getNotifSound());
        }
        if (payload.getSessionTimeout() != null) {
            pharmacist.setSessionTimeout(payload.getSessionTimeout());
        }
        if (payload.getTwoFactor() != null) {
            pharmacist.setTwoFactor(payload.getTwoFactor());
        }
        if (payload.getReadNotificationIds() != null) {
            pharmacist.setReadNotificationIds(payload.getReadNotificationIds().trim());
        }

        pharmacist = pharmacistRepository.save(pharmacist);
        ensureDefaults(pharmacist);
        return toDto(pharmacist);
    }

    @Transactional
    public Pharmacist ensureDefaultPharmacistExists() {
        Pharmacist pharmacist = resolveCurrentPharmacist();
        if (pharmacist != null) {
            return pharmacist;
        }

        throw new RuntimeException("No pharmacist profile exists to initialize.");
    }

    private Pharmacist resolveCurrentPharmacist() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()
            && authentication.getName() != null
            && !"anonymousUser".equalsIgnoreCase(authentication.getName())) {
            String username = authentication.getName().trim();

            return pharmacistRepository.findByPharmacistId(username)
                .or(() -> pharmacistRepository.findByEmailIgnoreCase(username))
                .or(() -> pharmacistRepository.findTopByOrderByIdAsc())
                .orElse(null);
        }

        return pharmacistRepository.findTopByOrderByIdAsc().orElse(null);
    }

    private void ensureDefaults(Pharmacist pharmacist) {
        boolean changed = false;

        if (pharmacist.getNotifStockAlerts() == null) {
            pharmacist.setNotifStockAlerts(true);
            changed = true;
        }
        if (pharmacist.getNotifPrescriptionQueue() == null) {
            pharmacist.setNotifPrescriptionQueue(true);
            changed = true;
        }
        if (pharmacist.getNotifSound() == null) {
            pharmacist.setNotifSound(false);
            changed = true;
        }
        if (pharmacist.getSessionTimeout() == null) {
            pharmacist.setSessionTimeout(30);
            changed = true;
        }
        if (pharmacist.getTwoFactor() == null) {
            pharmacist.setTwoFactor(false);
            changed = true;
        }
        if (pharmacist.getReadNotificationIds() == null) {
            pharmacist.setReadNotificationIds("");
            changed = true;
        }

        if (changed && pharmacist.getId() != null) {
            pharmacistRepository.save(pharmacist);
        }
    }

    private PharmacistProfileSettingsDto toDto(Pharmacist pharmacist) {
        PharmacistProfileSettingsDto dto = new PharmacistProfileSettingsDto();
        dto.setId(pharmacist.getId());
        dto.setPharmacistCode(pharmacist.getPharmacistId());
        dto.setFullName(pharmacist.getName());
        dto.setPhoneNumber(pharmacist.getPhone());
        dto.setEmailAddress(pharmacist.getEmail());
        dto.setLicenseNumber(pharmacist.getLicenseNumber());
        dto.setProfilePicture(pharmacist.getProfilePic());
        dto.setNotifStockAlerts(pharmacist.getNotifStockAlerts());
        dto.setNotifPrescriptionQueue(pharmacist.getNotifPrescriptionQueue());
        dto.setNotifSound(pharmacist.getNotifSound());
        dto.setSessionTimeout(pharmacist.getSessionTimeout());
        dto.setTwoFactor(pharmacist.getTwoFactor());
        dto.setMfaEnabled(mfaService.checkMfaRequired(pharmacist.getPharmacistId(), "PHARMACIST"));
        dto.setReadNotificationIds(pharmacist.getReadNotificationIds());
        return dto;
    }
}
