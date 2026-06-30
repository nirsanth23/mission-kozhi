package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.NurseDto;
import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.admin.repository.NurseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NurseService {

  private final NurseRepository nurseRepository;

  // Get all nurses or search by name/id
  public List<NurseDto> getAllNurses(String search) {
    List<Nurse> nurses;

    // Fetch all nurses and filter by search term in memory
    nurses = nurseRepository.findAll();

    if (search != null && !search.isBlank()) {
      String lowerSearch = search.toLowerCase();
      nurses = nurses.stream()
          .filter(n -> n.getName().toLowerCase().contains(lowerSearch) ||
              n.getNurseId().toLowerCase().contains(lowerSearch))
          .collect(Collectors.toList());
    }

    return nurses.stream().map(this::toDto).collect(Collectors.toList());
  }

  // Map Nurse entity to DTO
  private NurseDto toDto(Nurse nurse) {
    NurseDto dto = new NurseDto();
    dto.setId(nurse.getId());
    dto.setName(nurse.getName());
    dto.setNurseId(nurse.getNurseId());
    dto.setNic(nurse.getNic());
    dto.setPhoneCode(nurse.getPhoneCode());
    dto.setPhone(nurse.getPhone());
    dto.setEmail(nurse.getEmail());
    dto.setDob(nurse.getDob());
    dto.setProfilePic(nurse.getProfilePic());
    dto.setNicImage(nurse.getNicImage());
    dto.setStatus(nurse.getStatus());
    dto.setNurseType(nurse.getNurseType());
    dto.setNurseCategory(nurse.getNurseCategory());
    dto.setDepartmentType(nurse.getDepartmentType());
    dto.setDepartmentId(nurse.getDepartmentId());
    dto.setDepartmentName(nurse.getDepartmentName());
    dto.setWardNumber(nurse.getWardNumber());
    return dto;
  }
}
