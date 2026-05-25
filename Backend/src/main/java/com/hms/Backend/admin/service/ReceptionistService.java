package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.ReceptionistDto;
import com.hms.Backend.admin.model.Receptionist;
import com.hms.Backend.admin.repository.ReceptionistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReceptionistService {

  private final ReceptionistRepository receptionistRepository;

  // Get all receptionists or search by name/id
  public List<ReceptionistDto> getAllReceptionists(String search) {
    List<Receptionist> receptionists = receptionistRepository.findAll();

    if (search != null && !search.isBlank()) {
      String lowerSearch = search.toLowerCase();
      receptionists = receptionists.stream()
          .filter(r -> r.getName().toLowerCase().contains(lowerSearch) ||
              r.getReceptionistId().toLowerCase().contains(lowerSearch))
          .collect(Collectors.toList());
    }

    return receptionists.stream().map(this::toDto).collect(Collectors.toList());
  }

  // Map Receptionist entity to DTO
  private ReceptionistDto toDto(Receptionist receptionist) {
    ReceptionistDto dto = new ReceptionistDto();
    dto.setId(receptionist.getId());
    dto.setName(receptionist.getName());
    dto.setReceptionistId(receptionist.getReceptionistId());
    dto.setNic(receptionist.getNic());
    dto.setPhoneCode(receptionist.getPhoneCode());
    dto.setPhone(receptionist.getPhone());
    dto.setEmail(receptionist.getEmail());
    dto.setDob(receptionist.getDob());
    dto.setProfilePic(receptionist.getProfilePic());
    dto.setNicImage(receptionist.getNicImage());
    dto.setStatus(receptionist.getStatus());
    return dto;
  }
}
