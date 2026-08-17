package com.hms.Backend.receptionist.service;

import com.hms.Backend.admin.dto.ReceptionistDto;
import com.hms.Backend.admin.model.Receptionist;
import com.hms.Backend.admin.repository.ReceptionistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class SettingsService {

    private final ReceptionistRepository receptionistRepository;
    private final com.hms.Backend.login.service.MfaService mfaService;

    public ReceptionistDto getCurrentlyLoggedInReceptionistProfile() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        Receptionist receptionist = receptionistRepository.findByReceptionistId(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Receptionist profile not found"));
        return mapToDto(receptionist);
    }

    @Transactional
    public ReceptionistDto updateCurrentlyLoggedInReceptionistProfile(ReceptionistDto dto) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        Receptionist receptionist = receptionistRepository.findByReceptionistId(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Receptionist profile not found"));

        if (dto.getPhone() != null) {
            receptionist.setPhone(dto.getPhone());
        }
        if (dto.getProfilePic() != null) {
            receptionist.setProfilePic(dto.getProfilePic());
        }

        Receptionist saved = receptionistRepository.save(receptionist);
        return mapToDto(saved);
    }

    private ReceptionistDto mapToDto(Receptionist receptionist) {
        ReceptionistDto dto = new ReceptionistDto();
        dto.setId(receptionist.getId());
        dto.setName(receptionist.getName());
        dto.setReceptionistId(receptionist.getReceptionistId());
        dto.setNic(receptionist.getNic());
        dto.setDob(receptionist.getDob());
        dto.setPhoneCode(receptionist.getPhoneCode());
        dto.setPhone(receptionist.getPhone());
        dto.setEmail(receptionist.getEmail());
        dto.setProfilePic(receptionist.getProfilePic());
        dto.setNicImage(receptionist.getNicImage());
        dto.setStatus(receptionist.getStatus());
        dto.setMfaEnabled(mfaService.checkMfaRequired(receptionist.getReceptionistId(), "RECEPTIONIST"));
        return dto;
    }
}
