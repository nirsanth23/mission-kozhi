package com.hms.Backend.admin.service;

import com.hms.Backend.admin.model.AdminServiceLabPricing;
import com.hms.Backend.admin.model.AdminServiceLabNursePricingSection;
import com.hms.Backend.admin.repository.AdminServiceLabPricingRepository;
import com.hms.Backend.admin.repository.AdminServiceLabNursePricingSectionRepository;
import com.hms.Backend.doctor.dto.DoctorLabTestDto;
import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;
import com.hms.Backend.lab.model.enums.LabCategory;
import com.hms.Backend.lab.model.enums.SampleType;
import com.hms.Backend.lab.model.enums.ResultType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class AdminLabTestService {

    private final DoctorLabTestRepository testRepository;
    private final AdminServiceLabPricingRepository pricingRepository;
    private final AdminServiceLabNursePricingSectionRepository sectionRepository;

    public AdminLabTestService(
            DoctorLabTestRepository testRepository,
            AdminServiceLabPricingRepository pricingRepository,
            AdminServiceLabNursePricingSectionRepository sectionRepository
    ) {
        this.testRepository = testRepository;
        this.pricingRepository = pricingRepository;
        this.sectionRepository = sectionRepository;
    }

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

    @Transactional
    public DoctorLabTestDto createLabTest(DoctorLabTestDto dto) {
        if (dto.getCode() == null || dto.getCode().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Test code is required");
        }
        if (testRepository.findByTestCodeIgnoreCase(dto.getCode().trim()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Test code already exists");
        }

        DoctorLabTest test = new DoctorLabTest();
        test.setTestCode(dto.getCode().trim());
        test.setTestName(dto.getName() != null ? dto.getName().trim() : "");
        test.setLabCategory(dto.getLabCategory() != null ? dto.getLabCategory() : LabCategory.BIOCHEMISTRY);
        test.setSampleType(dto.getSampleType() != null ? dto.getSampleType() : SampleType.BLOOD);
        test.setResultType(dto.getResultType() != null ? dto.getResultType() : ResultType.NUMERIC);
        test.setActive(dto.getActive() != null ? dto.getActive() : true);
        test.setParameterSchema(dto.getParameterSchema());

        DoctorLabTest saved = testRepository.save(test);
        syncToPricing(saved, BigDecimal.ZERO); // default new test price to 0.00
        return toDto(saved);
    }

    @Transactional
    public DoctorLabTestDto updateLabTest(Long id, DoctorLabTestDto dto) {
        DoctorLabTest test = testRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lab test not found"));

        // If the code is changing, check for uniqueness
        String newCode = dto.getCode() != null ? dto.getCode().trim() : "";
        if (!newCode.isEmpty() && !newCode.equalsIgnoreCase(test.getTestCode())) {
            if (testRepository.findByTestCodeIgnoreCase(newCode).isPresent()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Test code already exists");
            }
            // Delete the old pricing entry so we don't have dangling pricing rows
            pricingRepository.findByTestCodeIgnoreCase(test.getTestCode())
                    .ifPresent(pricingRepository::delete);
            test.setTestCode(newCode);
        }

        test.setTestName(dto.getName() != null ? dto.getName().trim() : test.getTestName());
        test.setLabCategory(dto.getLabCategory() != null ? dto.getLabCategory() : test.getLabCategory());
        test.setSampleType(dto.getSampleType() != null ? dto.getSampleType() : test.getSampleType());
        test.setResultType(dto.getResultType() != null ? dto.getResultType() : test.getResultType());
        test.setActive(dto.getActive() != null ? dto.getActive() : test.getActive());
        test.setParameterSchema(dto.getParameterSchema() != null ? dto.getParameterSchema() : test.getParameterSchema());

        DoctorLabTest saved = testRepository.save(test);
        
        // Find existing pricing or create with 0.00
        BigDecimal currentCharge = pricingRepository.findByTestCodeIgnoreCase(saved.getTestCode())
                .map(AdminServiceLabPricing::getCharge)
                .orElse(BigDecimal.ZERO);
                
        syncToPricing(saved, currentCharge);
        return toDto(saved);
    }

    @Transactional
    public void deleteLabTest(Long id) {
        DoctorLabTest test = testRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lab test not found"));

        // Remove matched pricing row
        pricingRepository.findByTestCodeIgnoreCase(test.getTestCode())
                .ifPresent(pricingRepository::delete);

        testRepository.delete(test);
    }

    private void syncToPricing(DoctorLabTest test, BigDecimal charge) {
        AdminServiceLabPricing pricing = pricingRepository.findByTestCodeIgnoreCase(test.getTestCode())
                .orElse(new AdminServiceLabPricing());

        pricing.setTestCode(test.getTestCode());
        pricing.setItemName(test.getTestName());
        pricing.setCharge(charge != null ? charge : BigDecimal.ZERO);
        pricing.setStatus(test.getActive() ? "Active" : "Inactive");
        pricing.setLabCategory(test.getLabCategory());
        pricing.setSampleType(test.getSampleType());
        pricing.setResultType(test.getResultType());
        pricing.setParameterSchema(test.getParameterSchema());
        
        // Preserve existing section if already linked, otherwise find/create
        if (pricing.getSection() == null) {
            AdminServiceLabNursePricingSection section = findOrCreateSection(test.getLabCategory());
            pricing.setSection(section);
        }

        pricingRepository.save(pricing);
    }

    private AdminServiceLabNursePricingSection findOrCreateSection(LabCategory category) {
        if (category == null) category = LabCategory.BIOCHEMISTRY;
        String catName = category.name().toLowerCase();

        List<AdminServiceLabNursePricingSection> allSections = sectionRepository.findAll();
        for (AdminServiceLabNursePricingSection s : allSections) {
            String sk = s.getSectionKey() != null ? s.getSectionKey().toLowerCase() : "";
            String st = s.getSectionTitle() != null ? s.getSectionTitle().toLowerCase() : "";
            if (sk.contains(catName) || st.contains(catName)) {
                return s;
            }
        }

        String sectionKey = catName + "-lab";
        String sectionTitle = category.name().charAt(0) + category.name().substring(1).toLowerCase() + " Lab";

        AdminServiceLabNursePricingSection section = new AdminServiceLabNursePricingSection();
        section.setSectionKey(sectionKey);
        section.setSectionTitle(sectionTitle);
        section.setCategory(com.hms.Backend.admin.model.enums.PricingCategory.LAB);
        return sectionRepository.save(section);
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
        dto.setParameterSchema(test.getParameterSchema());
        return dto;
    }
}

