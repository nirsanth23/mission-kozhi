package com.hms.Backend.doctor.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hms.Backend.doctor.dto.DoctorProfileDto;
import com.hms.Backend.doctor.dto.DoctorWardPatientDto;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.InpatientRepository;

// Keeps track of patients currently admitted to the inpatient wards under this doctor.
@Service
public class DoctorWardService {

    @Autowired
    private DoctorProfileService doctorProfileService;

    @Autowired
    private InpatientRepository inpatientRepository;
    
    @Autowired
    private com.hms.Backend.admin.repository.WardRepository wardRepository;

    @Transactional(readOnly = true)
    // Retrieves a complete list of current ward patients from the system
    public List<DoctorWardPatientDto> getCurrentWardPatients() {
        DoctorProfileDto profile = doctorProfileService.getCurrentDoctorProfile();
        if (profile == null || profile.getWardNumber() == null || profile.getWardNumber().trim().isEmpty()) {
            return List.of();
        }

        String doctorCategory = profile.getWardNumber().trim();

        // Find wards matching the doctor's assigned category
        List<com.hms.Backend.admin.model.Ward> matchingWards = wardRepository.findByCategoryIgnoreCase(doctorCategory);
        List<String> wardNames = matchingWards.stream().map(com.hms.Backend.admin.model.Ward::getName).toList();

        if (wardNames.isEmpty()) {
            return List.of();
        }

        return inpatientRepository
            .findByWardInAndStatusIgnoreCaseOrderByCreatedAtDesc(wardNames, "ADMITTED")
            .stream()
            .map(this::toDto)
            .toList();
    }

    private DoctorWardPatientDto toDto(Inpatient inpatient) {
        DoctorWardPatientDto dto = new DoctorWardPatientDto();
        dto.setId(inpatient.getId());
        dto.setPatientId(inpatient.getPatientId());
        dto.setPatientName(inpatient.getPatientName());
        dto.setWard(inpatient.getWard());
        // look up ward category from wards table when available
        try {
            if (inpatient.getWard() != null) {
                java.util.Optional<com.hms.Backend.admin.model.Ward> wardOpt = wardRepository.findByNameIgnoreCase(inpatient.getWard().trim());
                wardOpt.ifPresent(w -> dto.setWardCategory(w.getCategory()));
            }
        } catch (Exception e) {
            // ignore and leave wardCategory null
        }
        dto.setRoom(inpatient.getRoom());
        dto.setDiagnosis(inpatient.getDiagnosis());
        dto.setAdmissionDate(inpatient.getAdmissionDate());
        dto.setStatus(inpatient.getStatus());
        return dto;
    }
}