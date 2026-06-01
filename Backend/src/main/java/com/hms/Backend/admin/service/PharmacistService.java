package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.PharmacistDto;
import com.hms.Backend.admin.model.Pharmacist;
import com.hms.Backend.admin.repository.PharmacistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PharmacistService {

  private final PharmacistRepository pharmacistRepository;

  // Get all pharmacists or search by name/id
  public List<PharmacistDto> getAllPharmacists(String search) {
    List<Pharmacist> pharmacists = pharmacistRepository.findAll();

    if (search != null && !search.isBlank()) {
      String lowerSearch = search.toLowerCase();
      pharmacists = pharmacists.stream()
          .filter(p -> p.getName().toLowerCase().contains(lowerSearch) ||
              p.getPharmacistId().toLowerCase().contains(lowerSearch))
          .collect(Collectors.toList());
    }

    return pharmacists.stream().map(this::toDto).collect(Collectors.toList());
  }

  // Map Pharmacist entity to DTO
  private PharmacistDto toDto(Pharmacist pharmacist) {
    PharmacistDto dto = new PharmacistDto();
    dto.setId(pharmacist.getId());
    dto.setName(pharmacist.getName());
    dto.setPharmacistId(pharmacist.getPharmacistId());
    dto.setNic(pharmacist.getNic());
    dto.setPhoneCode(pharmacist.getPhoneCode());
    dto.setPhone(pharmacist.getPhone());
    dto.setEmail(pharmacist.getEmail());
    dto.setDob(pharmacist.getDob());
    dto.setLicenseNumber(pharmacist.getLicenseNumber());
    dto.setProfilePic(pharmacist.getProfilePic());
    dto.setNicImage(pharmacist.getNicImage());
    dto.setStatus(pharmacist.getStatus());
    return dto;
  }
}
