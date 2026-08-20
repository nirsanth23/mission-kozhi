package com.hms.Backend.admin.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hms.Backend.admin.model.AdminServiceLabPricing;
import com.hms.Backend.admin.model.AdminServiceLabNursePricingSection;
import com.hms.Backend.admin.model.enums.PricingCategory;
import com.hms.Backend.admin.repository.AdminServiceLabPricingRepository;
import com.hms.Backend.admin.repository.AdminServiceLabNursePricingSectionRepository;
import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;
import com.hms.Backend.lab.model.enums.LabCategory;
import com.hms.Backend.lab.model.enums.SampleType;
import com.hms.Backend.lab.model.enums.ResultType;

@Service
public class AdminServiceLabPricingService {

    private final AdminServiceLabPricingRepository pricingRepository;
    private final AdminServiceLabNursePricingSectionRepository sectionRepository;
    private final DoctorLabTestRepository doctorLabTestRepository;

    public AdminServiceLabPricingService(
        AdminServiceLabPricingRepository pricingRepository,
        AdminServiceLabNursePricingSectionRepository sectionRepository,
        DoctorLabTestRepository doctorLabTestRepository
    ) {
        this.pricingRepository = pricingRepository;
        this.sectionRepository = sectionRepository;
        this.doctorLabTestRepository = doctorLabTestRepository;
    }

    @Transactional
    public void cleanupDuplicateSections() {
        List<AdminServiceLabNursePricingSection> sections = sectionRepository.findAll();
        for (AdminServiceLabNursePricingSection sec : sections) {
            String key = sec.getSectionKey() == null ? "" : sec.getSectionKey().trim().toLowerCase();
            String title = sec.getSectionTitle() == null ? "" : sec.getSectionTitle().trim().toLowerCase();

            for (AdminServiceLabNursePricingSection target : sections) {
                if (target.getId().equals(sec.getId())) continue;
                String targetKey = target.getSectionKey() == null ? "" : target.getSectionKey().trim().toLowerCase();
                String targetTitle = target.getSectionTitle() == null ? "" : target.getSectionTitle().trim().toLowerCase();

                boolean isDuplicate = (targetKey.startsWith(key + "-") || targetTitle.startsWith(title + " "))
                        && (targetKey.contains("lab") || targetTitle.contains("lab"));

                if (isDuplicate) {
                    List<AdminServiceLabPricing> orphanRows = pricingRepository.findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(key);
                    for (AdminServiceLabPricing row : orphanRows) {
                        row.setSection(target);
                        pricingRepository.save(row);
                    }
                    sectionRepository.delete(sec);
                    break;
                }
            }
        }
    }

    /**
     * Fetches all lab pricing sections and their items.
     * Everything is grouped by section titles like 'Hematology', 'Biochemistry', etc.
     */
    public List<Map<String, Object>> getAllGrouped() {
        try {
            cleanupDuplicateSections();
        } catch (Exception ignored) {}

        List<AdminServiceLabNursePricingSection> sections = sectionRepository.findAllByOrderBySectionTitleAsc();
        List<AdminServiceLabPricing> rows = pricingRepository.findAllByOrderBySectionSectionTitleAscDisplayOrderAscIdAsc();
        Map<String, Map<String, Object>> grouped = new LinkedHashMap<>();

        for (AdminServiceLabNursePricingSection section : sections) {
            PricingCategory cat = section.getCategory();
            if (cat == null) {
                if (!"nursing_services".equalsIgnoreCase(section.getSectionKey()) && !"nursing-services".equalsIgnoreCase(section.getSectionKey())) {
                    cat = PricingCategory.LAB;
                }
            }
            if (cat != PricingCategory.LAB) continue;
            String key = normalizeSectionKey(section.getSectionKey());
            grouped.putIfAbsent(key, createSectionResponse(key, section.getSectionTitle(), PricingCategory.LAB));
        }

        for (AdminServiceLabPricing row : rows) {
            if (row.getSection() == null) continue;
            if (!"Active".equalsIgnoreCase(row.getStatus())) continue;
            String key = normalizeSectionKey(row.getSection().getSectionKey());
            if (grouped.containsKey(key)) {
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> items = (List<Map<String, Object>>) grouped.get(key).get("items");
                items.add(toItemMap(row));
            }
        }

        return new ArrayList<>(grouped.values());
    }

    /**
     * Gets all the items and details for one specific section (e.g., just 'Hematology').
     */
    public Map<String, Object> getBySection(String sectionKey) {
        String normalizedSectionKey = normalizeSectionKey(sectionKey);
        Optional<AdminServiceLabNursePricingSection> sectionMetaOpt = sectionRepository
            .findBySectionKeyIgnoreCase(normalizedSectionKey);

        List<AdminServiceLabPricing> rows = pricingRepository
            .findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(normalizedSectionKey);

        if (sectionMetaOpt.isEmpty() && rows.isEmpty()) {
            return null;
        }

        String sectionTitle = sectionMetaOpt
            .map(AdminServiceLabNursePricingSection::getSectionTitle)
            .orElseGet(() -> rows.isEmpty() ? "Unknown Section" : rows.get(0).getSection().getSectionTitle());

        Map<String, Object> section = createSectionResponse(normalizedSectionKey, sectionTitle, PricingCategory.LAB);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> items = (List<Map<String, Object>>) section.get("items");
        for (AdminServiceLabPricing row : rows) {
            if (!"Active".equalsIgnoreCase(row.getStatus())) continue;
            items.add(toItemMap(row));
        }
        return section;
    }

    /**
     * Replaces all items in a section with a new list.
     * Important: It remembers the 'Status' (Active/Inactive) of old items 
     * if they are re-added in the new list.
     */
    @Transactional
    public Map<String, Object> replaceSectionItems(String sectionKey, String sectionTitle, List<PricingItemRequest> itemRequests) {
        String normalizedSectionKey = normalizeSectionKey(sectionKey);
        
        String finalTitle = (sectionTitle == null || sectionTitle.trim().isEmpty()) 
            ? toSectionTitleFromKey(normalizedSectionKey) 
            : sectionTitle.trim();

        AdminServiceLabNursePricingSection sectionRef = upsertSection(normalizedSectionKey, finalTitle);

        Map<String, String> existingStatuses = new java.util.HashMap<>();
        List<AdminServiceLabPricing> existingInactive = new ArrayList<>();
        pricingRepository.findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(normalizedSectionKey)
            .forEach(row -> {
                String key = (row.getTestCode() != null && !row.getTestCode().isEmpty()) ? row.getTestCode() : row.getItemName();
                existingStatuses.put(key, row.getStatus());
                if (!"Active".equalsIgnoreCase(row.getStatus())) {
                    AdminServiceLabPricing inact = new AdminServiceLabPricing();
                    inact.setSection(sectionRef);
                    inact.setItemName(row.getItemName());
                    inact.setTestCode(row.getTestCode());
                    inact.setCharge(row.getCharge());
                    inact.setStatus("Inactive");
                    inact.setLabCategory(row.getLabCategory());
                    inact.setSampleType(row.getSampleType());
                    inact.setResultType(row.getResultType());
                    inact.setParameterSchema(row.getParameterSchema());
                    inact.setDisplayOrder(row.getDisplayOrder());
                    existingInactive.add(inact);
                }
            });
        
        pricingRepository.deleteBySectionSectionKeyIgnoreCase(normalizedSectionKey);
        pricingRepository.flush();

        List<AdminServiceLabPricing> toSave = new ArrayList<>();
        for (int i = 0; i < itemRequests.size(); i++) {
            PricingItemRequest item = itemRequests.get(i);
            if (item == null) continue;

            String itemName = item.getName() == null ? "" : item.getName().trim();
            if (itemName.isEmpty()) continue;

            AdminServiceLabPricing row = new AdminServiceLabPricing();
            row.setSection(sectionRef);
            row.setItemName(itemName);
            row.setTestCode(item.getTestCode());
            row.setCharge(item.getCharge() == null ? BigDecimal.ZERO : item.getCharge());
            row.setLabCategory(item.getLabCategory() != null ? item.getLabCategory() : deriveLabCategoryFromSectionKey(normalizedSectionKey));
            row.setSampleType(item.getSampleType());
            row.setResultType(item.getResultType());
            row.setParameterSchema(item.getParameterSchema());
            
            String lookupKey = (item.getTestCode() != null && !item.getTestCode().isEmpty()) ? item.getTestCode() : itemName;
            row.setStatus(existingStatuses.getOrDefault(lookupKey, "Active"));
            row.setDisplayOrder(i);
            toSave.add(row);
        }

        toSave.addAll(existingInactive);

        List<AdminServiceLabPricing> saved = pricingRepository.saveAll(toSave);
        saved.forEach(this::syncToDoctorLabTest);

        Map<String, Object> section = createSectionResponse(normalizedSectionKey, finalTitle, PricingCategory.LAB);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> items = (List<Map<String, Object>>) section.get("items");
        saved.stream()
            .filter(row -> "Active".equalsIgnoreCase(row.getStatus()))
            .sorted((a, b) -> Integer.compare(a.getDisplayOrder(), b.getDisplayOrder()))
            .forEach(row -> items.add(toItemMap(row)));

        return section;
    }

    /**
     * Renames a section or updates its key.
     */
    @Transactional
    public AdminServiceLabNursePricingSection createOrUpdateSection(String sectionKey, String sectionTitle) {
        return upsertSection(normalizeSectionKey(sectionKey), sectionTitle.trim());
    }

    @Transactional
    public void deleteSection(String sectionKey) {
        String normalizedSectionKey = normalizeSectionKey(sectionKey);
        pricingRepository.deleteBySectionSectionKeyIgnoreCase(normalizedSectionKey);
        sectionRepository.deleteBySectionKeyIgnoreCase(normalizedSectionKey);
    }

    /**
     * Adds a single new item (test or service) to a specific section.
     */
    @Transactional
    public Map<String, Object> createItem(String sectionKey, String sectionTitle, String itemName, String testCode, BigDecimal charge, String status, Integer displayOrder, LabCategory labCategory, SampleType sampleType, ResultType resultType, String parameterSchema) {
        AdminServiceLabNursePricingSection sectionRef = upsertSection(normalizeSectionKey(sectionKey), sectionTitle);
        AdminServiceLabPricing row = new AdminServiceLabPricing();
        row.setSection(sectionRef);
        row.setItemName(itemName.trim());
        row.setTestCode(testCode);
        row.setCharge(charge);
        row.setStatus(normalizeStatus(status));
        row.setDisplayOrder(displayOrder == null ? 0 : displayOrder);
        row.setLabCategory(labCategory != null ? labCategory : deriveLabCategoryFromSectionKey(sectionKey));
        row.setSampleType(sampleType);
        row.setResultType(resultType);
        row.setParameterSchema(parameterSchema);
        
        AdminServiceLabPricing saved = pricingRepository.save(row);
        syncToDoctorLabTest(saved);
        return toItemMap(saved);
    }

    @Transactional
    public Map<String, Object> updateItem(Long id, String sectionKey, String sectionTitle, String itemName, String testCode, BigDecimal charge, String status, Integer displayOrder, LabCategory labCategory, SampleType sampleType, ResultType resultType, String parameterSchema) {
        Optional<AdminServiceLabPricing> existingOpt = pricingRepository.findById(id);
        if (existingOpt.isEmpty()) return null;

        AdminServiceLabNursePricingSection sectionRef = upsertSection(normalizeSectionKey(sectionKey), sectionTitle);
        AdminServiceLabPricing row = existingOpt.get();
        row.setSection(sectionRef);
        row.setItemName(itemName.trim());
        row.setTestCode(testCode);
        row.setCharge(charge);
        row.setStatus(normalizeStatus(status));
        row.setDisplayOrder(displayOrder == null ? 0 : displayOrder);
        row.setLabCategory(labCategory != null ? labCategory : deriveLabCategoryFromSectionKey(sectionKey));
        row.setSampleType(sampleType);
        row.setResultType(resultType);
        row.setParameterSchema(parameterSchema);
        
        AdminServiceLabPricing saved = pricingRepository.save(row);
        syncToDoctorLabTest(saved);
        return toItemMap(saved);
    }

    @Transactional
    public boolean deleteItem(Long id) {
        if (!pricingRepository.existsById(id)) return false;
        pricingRepository.deleteById(id);
        return true;
    }

    /**
     * Updates or creates (Upsert) a section in the database.
     */
    private AdminServiceLabNursePricingSection upsertSection(String sectionKey, String sectionTitle) {
        AdminServiceLabNursePricingSection section = sectionRepository
            .findBySectionKeyIgnoreCase(sectionKey)
            .orElseGet(AdminServiceLabNursePricingSection::new);

        section.setSectionKey(sectionKey);
        section.setSectionTitle(sectionTitle);
        section.setCategory(PricingCategory.LAB); 
        return sectionRepository.save(section);
    }

    private Map<String, Object> createSectionResponse(String sectionKey, String sectionTitle, PricingCategory category) {
        Map<String, Object> section = new LinkedHashMap<>();
        section.put("sectionKey", sectionKey);
        section.put("title", sectionTitle);
        section.put("category", category != null ? category.name() : null);
        section.put("items", new ArrayList<Map<String, Object>>());
        return section;
    }

    private Map<String, Object> toItemMap(AdminServiceLabPricing row) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", row.getId());
        item.put("name", row.getItemName());
        item.put("testCode", row.getTestCode());
        item.put("charge", row.getCharge());
        item.put("status", row.getStatus());
        item.put("displayOrder", row.getDisplayOrder());
        item.put("labCategory", row.getLabCategory() != null ? row.getLabCategory().name() : null);
        item.put("sampleType", row.getSampleType() != null ? row.getSampleType().name() : null);
        item.put("resultType", row.getResultType() != null ? row.getResultType().name() : null);
        item.put("parameterSchema", row.getParameterSchema());
        return item;
    }

    private String normalizeSectionKey(String sectionKey) {
        return sectionKey == null ? "" : sectionKey.trim().toLowerCase().replace(' ', '-');
    }

    private String normalizeStatus(String status) {
        if (status == null) return "Active";
        String trimmed = status.trim();
        return trimmed.equalsIgnoreCase("inactive") ? "Inactive" : "Active";
    }

    private String toSectionTitleFromKey(String sectionKey) {
        String key = normalizeSectionKey(sectionKey);
        if (key.isEmpty()) return "Uncategorized";
        String[] parts = key.split("-");
        StringBuilder title = new StringBuilder();
        for (String part : parts) {
            if (part.isEmpty()) continue;
            if (title.length() > 0) title.append(' ');
            title.append(Character.toUpperCase(part.charAt(0)));
            if (part.length() > 1) title.append(part.substring(1));
        }
        return title.toString();
    }

    private LabCategory deriveLabCategoryFromSectionKey(String sectionKey) {
        if (sectionKey == null) return LabCategory.BIOCHEMISTRY;
        String key = sectionKey.toLowerCase();
        if (key.contains("hematology")) return LabCategory.HEMATOLOGY;
        if (key.contains("biochemistry")) return LabCategory.BIOCHEMISTRY;
        if (key.contains("microbiology")) return LabCategory.MICROBIOLOGY;
        if (key.contains("immunology")) return LabCategory.IMMUNOLOGY;
        if (key.contains("pathology")) return LabCategory.PATHOLOGY;
        return LabCategory.BIOCHEMISTRY;
    }

    private void syncToDoctorLabTest(AdminServiceLabPricing pricing) {
        if (pricing.getTestCode() == null || pricing.getTestCode().trim().isEmpty()) {
            return;
        }
        
        DoctorLabTest clinicalTest = doctorLabTestRepository.findByTestCodeIgnoreCase(pricing.getTestCode().trim())
                .orElse(new DoctorLabTest());
        
        clinicalTest.setTestCode(pricing.getTestCode().trim());
        clinicalTest.setTestName(pricing.getItemName());
        clinicalTest.setLabCategory(pricing.getLabCategory() != null ? pricing.getLabCategory() : deriveLabCategoryFromSectionKey(pricing.getSection().getSectionKey()));
        clinicalTest.setSampleType(pricing.getSampleType() != null ? pricing.getSampleType() : SampleType.BLOOD);
        clinicalTest.setResultType(pricing.getResultType() != null ? pricing.getResultType() : ResultType.NUMERIC);
        clinicalTest.setActive("Active".equalsIgnoreCase(pricing.getStatus()));
        clinicalTest.setParameterSchema(pricing.getParameterSchema());
        
        doctorLabTestRepository.save(clinicalTest);
    }

    public static class PricingItemRequest {
        private String name;
        private String testCode;
        private BigDecimal charge;
        private String status;
        private LabCategory labCategory;
        private SampleType sampleType;
        private ResultType resultType;
        private String parameterSchema;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getTestCode() { return testCode; }
        public void setTestCode(String testCode) { this.testCode = testCode; }
        public BigDecimal getCharge() { return charge; }
        public void setCharge(BigDecimal charge) { this.charge = charge; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public LabCategory getLabCategory() { return labCategory; }
        public void setLabCategory(LabCategory labCategory) { this.labCategory = labCategory; }
        public SampleType getSampleType() { return sampleType; }
        public void setSampleType(SampleType sampleType) { this.sampleType = sampleType; }
        public ResultType getResultType() { return resultType; }
        public void setResultType(ResultType resultType) { this.resultType = resultType; }
        public String getParameterSchema() { return parameterSchema; }
        public void setParameterSchema(String parameterSchema) { this.parameterSchema = parameterSchema; }
    }
}
