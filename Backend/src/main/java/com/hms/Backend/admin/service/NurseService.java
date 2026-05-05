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

  public List<NurseDto> getAllNurses(String search) {
    List<Nurse> nurses;

    // We haven't added a custom search method to NurseRepository yet,
    // so we will just fetch all and filter in memory for now, or fetch all if no
    // search.
    // Over time, a custom @Query or derived query should be added safely.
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
    return dto;
  }
}
