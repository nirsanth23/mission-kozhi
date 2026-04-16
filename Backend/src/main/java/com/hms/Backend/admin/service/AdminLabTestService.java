package com.hms.Backend.admin.service;

import com.hms.Backend.doctor.dto.DoctorLabTestDto;
import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;
import com.hms.Backend.lab.model.enums.LabCategory;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminLabTestService {

    private final DoctorLabTestRepository testRepository;

    public List<DoctorLabTestDto> getAllLabTests() {
        return testRepository.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public List<DoctorLabTestDto> getLabTestsByCategory(LabCategory category) {
        return testRepository.findByActiveTrueAndLabCategoryOrderByTestCodeAsc(category).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    private DoctorLabTestDto toDto(DoctorLabTest test) {
        DoctorLabTestDto dto = new DoctorLabTestDto();
        dto.setId(test.getId());
        dto.setCode(test.getTestCode());
        dto.setName(test.getTestName());
        dto.setLabCategory(test.getLabCategory());
        dto.setSampleType(test.getSampleType());
        dto.setResultType(test.getResultType());
        dto.setActive(test.getActive());
        return dto;
    }
}
