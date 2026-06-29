package com.hms.Backend.admin.controller;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.AdminServiceLabNursePricingSection;
import com.hms.Backend.admin.model.enums.PricingCategory;
import com.hms.Backend.admin.service.AdminServiceLabPricingService;
import com.hms.Backend.admin.service.AdminServiceLabPricingService.PricingItemRequest;
import com.hms.Backend.lab.model.enums.LabCategory;
import com.hms.Backend.lab.model.enums.SampleType;
import com.hms.Backend.lab.model.enums.ResultType;

/**
 * This controller handles API requests for managing lab test pricing 
 * and service charges in the Admin portal.
 */
@RestController
@RequestMapping("/api/admin/service-lab-pricing")
public class AdminServiceLabPricingController {

    private final AdminServiceLabPricingService pricingService;

    public AdminServiceLabPricingController(AdminServiceLabPricingService pricingService) {
        this.pricingService = pricingService;
    }

    /**
     * Gets all pricing items grouped by their category (e.g., Hematology, Biochemistry).
     */
    @GetMapping
    public ResponseEntity<?> getAllGrouped() {
        return ResponseEntity.ok(pricingService.getAllGrouped());
    }

    @GetMapping("/{sectionKey}")
    public ResponseEntity<?> getBySection(@PathVariable String sectionKey) {
        if (sectionKey == null || sectionKey.trim().isEmpty()) {
            return badRequest("sectionKey is required");
        }
        Map<String, Object> section = pricingService.getBySection(sectionKey);
        if (section == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Section not found"));
        }
        return ResponseEntity.ok(section);
    }

    /**
     * Replaces all items within a specific section (like Hematology) with new ones.
     */
    @PutMapping("/{sectionKey}")
    public ResponseEntity<?> replaceSectionItems(@PathVariable String sectionKey, @RequestBody SectionUpsertRequest request) {
        if (sectionKey == null || sectionKey.trim().isEmpty()) {
            return badRequest("sectionKey is required");
        }
        if (request == null || request.getItems() == null) {
            return badRequest("Request body must include items");
        }
        return ResponseEntity.ok(pricingService.replaceSectionItems(sectionKey, request.getSectionTitle(), request.getItems()));
    }

    @PostMapping("/section")
    public ResponseEntity<?> createOrUpdateSection(@RequestBody SectionOnlyRequest request) {
        if (request == null || request.getSectionKey() == null || request.getSectionKey().trim().isEmpty()) {
            return badRequest("sectionKey is required");
        }
        if (request.getSectionTitle() == null || request.getSectionTitle().trim().isEmpty()) {
            return badRequest("sectionTitle is required");
        }

        AdminServiceLabNursePricingSection saved = pricingService.createOrUpdateSection(request.getSectionKey(), request.getSectionTitle());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
            "id", saved.getId(),
            "sectionKey", saved.getSectionKey(),
            "title", saved.getSectionTitle(),
            "category", PricingCategory.LAB.name()
        ));
    }

    @DeleteMapping("/section/{sectionKey}")
    public ResponseEntity<?> deleteSection(@PathVariable String sectionKey) {
        if (sectionKey == null || sectionKey.trim().isEmpty()) {
            return badRequest("sectionKey is required");
        }
        pricingService.deleteSection(sectionKey);
        return ResponseEntity.noContent().build();
    }

    @PostMapping
    public ResponseEntity<?> addItem(@RequestBody CreateOrUpdateItemRequest request) {
        Optional<ResponseEntity<Map<String, Object>>> validationError = validateCreateOrUpdateRequest(request, true);
        if (validationError.isPresent()) return validationError.get();

        return ResponseEntity.status(HttpStatus.CREATED).body(pricingService.createItem(
            request.getSectionKey(), request.getSectionTitle(), request.getName(), 
            request.getTestCode(), request.getCharge(), request.getStatus(), request.getDisplayOrder(),
            request.getLabCategory(), request.getSampleType(), request.getResultType(), request.getParameterSchema()
        ));
    }

    @PutMapping("/item/{id}")
    public ResponseEntity<?> updateItem(@PathVariable Long id, @RequestBody CreateOrUpdateItemRequest request) {
        Optional<ResponseEntity<Map<String, Object>>> validationError = validateCreateOrUpdateRequest(request, false);
        if (validationError.isPresent()) return validationError.get();

        Map<String, Object> saved = pricingService.updateItem(
            id, request.getSectionKey(), request.getSectionTitle(), request.getName(), 
            request.getTestCode(), request.getCharge(), request.getStatus(), request.getDisplayOrder(),
            request.getLabCategory(), request.getSampleType(), request.getResultType(), request.getParameterSchema()
        );
        if (saved == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Item not found"));
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/item/{id}")
    public ResponseEntity<?> deleteItem(@PathVariable Long id) {
        boolean deleted = pricingService.deleteItem(id);
        if (!deleted) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Item not found"));
        return ResponseEntity.noContent().build();
    }

    private Optional<ResponseEntity<Map<String, Object>>> validateCreateOrUpdateRequest(CreateOrUpdateItemRequest request, boolean requireDisplayOrder) {
        if (request == null) return Optional.of(badRequest("Request body is required"));
        if (request.getSectionKey() == null || request.getSectionKey().trim().isEmpty()) return Optional.of(badRequest("sectionKey is required"));
        if (request.getSectionTitle() == null || request.getSectionTitle().trim().isEmpty()) return Optional.of(badRequest("sectionTitle is required"));
        if (request.getName() == null || request.getName().trim().isEmpty()) return Optional.of(badRequest("name is required"));
        if (request.getCharge() == null || request.getCharge().compareTo(BigDecimal.ZERO) < 0) return Optional.of(badRequest("charge must be zero or positive"));
        if (requireDisplayOrder && request.getDisplayOrder() == null) return Optional.of(badRequest("displayOrder is required"));
        return Optional.empty();
    }

    private ResponseEntity<Map<String, Object>> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    public static class SectionUpsertRequest {
        private String sectionTitle;
        private List<PricingItemRequest> items;
        public String getSectionTitle() { return sectionTitle; }
        public void setSectionTitle(String sectionTitle) { this.sectionTitle = sectionTitle; }
        public List<PricingItemRequest> getItems() { return items; }
        public void setItems(List<PricingItemRequest> items) { this.items = items; }
    }

    public static class SectionOnlyRequest {
        private String sectionKey;
        private String sectionTitle;
        public String getSectionKey() { return sectionKey; }
        public void setSectionKey(String sectionKey) { this.sectionKey = sectionKey; }
        public String getSectionTitle() { return sectionTitle; }
        public void setSectionTitle(String sectionTitle) { this.sectionTitle = sectionTitle; }
    }

    public static class CreateOrUpdateItemRequest {
        private String sectionKey;
        private String sectionTitle;
        private String name;
        private String testCode;
        private BigDecimal charge;
        private String status;
        private Integer displayOrder;
        private LabCategory labCategory;
        private SampleType sampleType;
        private ResultType resultType;
        private String parameterSchema;

        public String getSectionKey() { return sectionKey; }
        public void setSectionKey(String sectionKey) { this.sectionKey = sectionKey; }
        public String getSectionTitle() { return sectionTitle; }
        public void setSectionTitle(String sectionTitle) { this.sectionTitle = sectionTitle; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getTestCode() { return testCode; }
        public void setTestCode(String testCode) { this.testCode = testCode; }
        public BigDecimal getCharge() { return charge; }
        public void setCharge(BigDecimal charge) { this.charge = charge; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public Integer getDisplayOrder() { return displayOrder; }
        public void setDisplayOrder(Integer displayOrder) { this.displayOrder = displayOrder; }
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
