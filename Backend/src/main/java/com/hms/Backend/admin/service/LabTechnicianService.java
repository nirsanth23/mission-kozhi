package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.LabTechnicianDto;
import com.hms.Backend.admin.model.LabTechnician;
import com.hms.Backend.admin.repository.LabTechnicianRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LabTechnicianService {

  private final LabTechnicianRepository labTechnicianRepository;

  public List<LabTechnicianDto> getAllLabTechnicians(String search) {
    List<LabTechnician> labTechnicians = labTechnicianRepository.findAll();

    if (search != null && !search.isBlank()) {
      String lowerSearch = search.toLowerCase();
      labTechnicians = labTechnicians.stream()
          .filter(l -> l.getName().toLowerCase().contains(lowerSearch) ||
              l.getLabTechId().toLowerCase().contains(lowerSearch))
          .collect(Collectors.toList());
    }

    return labTechnicians.stream().map(this::toDto).collect(Collectors.toList());
  }

  private LabTechnicianDto toDto(LabTechnician labTech) {
    LabTechnicianDto dto = new LabTechnicianDto();
    dto.setId(labTech.getId());
    dto.setName(labTech.getName());
    dto.setLabTechId(labTech.getLabTechId());
    dto.setNic(labTech.getNic());
    dto.setPhoneCode(labTech.getPhoneCode());
    dto.setPhone(labTech.getPhone());
    dto.setEmail(labTech.getEmail());
    dto.setDob(labTech.getDob());
    dto.setAssignedLab(labTech.getAssignedLab());
    dto.setProfilePic(labTech.getProfilePic());
    dto.setLicensePic(labTech.getLicensePic());
    dto.setStatus(labTech.getStatus());
    return dto;
  }
}
