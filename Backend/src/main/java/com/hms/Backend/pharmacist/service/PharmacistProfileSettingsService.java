package com.hms.Backend.pharmacist.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hms.Backend.admin.model.Pharmacist;
import com.hms.Backend.admin.repository.PharmacistRepository;
import com.hms.Backend.pharmacist.dto.PharmacistProfileSettingsDto;

@Service
public class PharmacistProfileSettingsService {

    private static final Long DEFAULT_PHARMACIST_ID = 1L;
    private static final String DEFAULT_PHARMACIST_CODE = "HMS-PHR-001";

    private final PharmacistRepository pharmacistRepository;

    public PharmacistProfileSettingsService(PharmacistRepository pharmacistRepository) {
        this.pharmacistRepository = pharmacistRepository;
    }

    @Transactional
    public PharmacistProfileSettingsDto getCurrentProfile() {
        Pharmacist pharmacist = resolveCurrentPharmacist();
        if (pharmacist == null) {
            pharmacist = ensureDefaultPharmacistExists();
        }
        ensureDefaults(pharmacist);
        return toDto(pharmacist);
    }

    @Transactional
    public PharmacistProfileSettingsDto updateCurrentProfile(PharmacistProfileSettingsDto payload) {
        Pharmacist pharmacist = resolveCurrentPharmacist();
        if (pharmacist == null) {
            pharmacist = ensureDefaultPharmacistExists();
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
            pharmacist = ensureDefaultPharmacistExists();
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

        Pharmacist created = new Pharmacist();
        created.setPharmacistId(DEFAULT_PHARMACIST_CODE);
        created.setName("Pharmacist User");
        created.setNic("000000000V");
        created.setDob("1990-01-01");
        created.setPhoneCode("+94");
        created.setPhone("0770000000");
        created.setEmail("pharmacist@hospital.com");
        created.setLicenseNumber("PHARM-0001");
        created.setStatus("Available");
        ensureDefaults(created);
        return pharmacistRepository.save(created);
    }

    private Pharmacist resolveCurrentPharmacist() {
        Pharmacist pharmacist = pharmacistRepository.findById(DEFAULT_PHARMACIST_ID).orElse(null);
        if (pharmacist != null) {
            return pharmacist;
        }

        pharmacist = pharmacistRepository.findByPharmacistId(DEFAULT_PHARMACIST_CODE).orElse(null);
        if (pharmacist != null) {
            return pharmacist;
        }

        return pharmacistRepository.findAll().stream().findFirst().orElse(null);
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
        return dto;
    }
}
