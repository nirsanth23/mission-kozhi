package com.hms.Backend.admin.controller;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.AdminServiceNursePricing;
import com.hms.Backend.admin.model.AdminServiceLabNursePricingSection;
import com.hms.Backend.admin.repository.AdminServiceNursePricingRepository;
import com.hms.Backend.admin.repository.AdminServiceLabNursePricingSectionRepository;

@RestController
@RequestMapping("/api/admin/service-nurse-pricing")
public class AdminServiceNursePricingController {

    private final AdminServiceNursePricingRepository pricingRepository;
    private final AdminServiceLabNursePricingSectionRepository sectionRepository;

    public AdminServiceNursePricingController(
        AdminServiceNursePricingRepository pricingRepository,
        AdminServiceLabNursePricingSectionRepository sectionRepository
    ) {
        this.pricingRepository = pricingRepository;
        this.sectionRepository = sectionRepository;
    }

    @GetMapping
    public ResponseEntity<?> getAllGrouped() {
        List<AdminServiceLabNursePricingSection> sections = sectionRepository.findAllByOrderBySectionTitleAsc();
        List<AdminServiceNursePricing> rows = pricingRepository.findAllByOrderBySectionSectionTitleAscDisplayOrderAscIdAsc();
        Map<String, Map<String, Object>> grouped = new LinkedHashMap<>();

        for (AdminServiceLabNursePricingSection section : sections) {
            // Only include nursing_services for this controller
            if (!section.getSectionKey().equalsIgnoreCase("nursing_services")) continue;
            String key = normalizeSectionKey(section.getSectionKey());
            grouped.putIfAbsent(key, createSectionResponse(key, section.getSectionTitle()));
        }

        for (AdminServiceNursePricing row : rows) {
            if (row.getSection() == null) continue;
            String key = normalizeSectionKey(row.getSection().getSectionKey());
            if (grouped.containsKey(key)) {
                List<Map<String, Object>> items = castItems(grouped.get(key).get("items"));
                items.add(toItemMap(row));
            }
        }

        return ResponseEntity.ok(new ArrayList<>(grouped.values()));
    }

    @GetMapping("/{sectionKey}")
    public ResponseEntity<?> getBySection(@PathVariable String sectionKey) {
        String normalizedSectionKey = normalizeSectionKey(sectionKey);
        if (normalizedSectionKey.isEmpty()) {
            return badRequest("sectionKey is required");
        }

        Optional<AdminServiceLabNursePricingSection> sectionMetaOpt = sectionRepository
            .findBySectionKeyIgnoreCase(normalizedSectionKey);

        List<AdminServiceNursePricing> rows = pricingRepository
            .findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(normalizedSectionKey);

        if (sectionMetaOpt.isEmpty() && rows.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Section not found"));
        }

        String sectionTitle = sectionMetaOpt
            .map(AdminServiceLabNursePricingSection::getSectionTitle)
            .orElseGet(() -> rows.isEmpty() ? "Unknown Section" : rows.get(0).getSection().getSectionTitle());

        Map<String, Object> section = createSectionResponse(normalizedSectionKey, sectionTitle);
        List<Map<String, Object>> items = castItems(section.get("items"));
        for (AdminServiceNursePricing row : rows) {
            items.add(toItemMap(row));
        }
        return ResponseEntity.ok(section);
    }

    @PutMapping("/{sectionKey}")
    @Transactional
    public ResponseEntity<?> replaceSectionItems(@PathVariable String sectionKey, @RequestBody SectionUpsertRequest request) {
        String normalizedSectionKey = normalizeSectionKey(sectionKey);
        if (normalizedSectionKey.isEmpty()) {
            return badRequest("sectionKey is required");
        }
        if (request == null || request.getItems() == null) {
            return badRequest("Request body must include items");
        }

        String sectionTitle = request.getSectionTitle();
        if (sectionTitle == null || sectionTitle.trim().isEmpty()) {
            sectionTitle = toSectionTitleFromKey(normalizedSectionKey);
        }

        AdminServiceLabNursePricingSection sectionRef = upsertSection(normalizedSectionKey, sectionTitle.trim());

        pricingRepository.deleteBySectionSectionKeyIgnoreCase(normalizedSectionKey);

        List<AdminServiceNursePricing> toSave = new ArrayList<>();
        for (int i = 0; i < request.getItems().size(); i++) {
            PricingItemRequest item = request.getItems().get(i);
            if (item == null) {
                continue;
            }

            String itemName = item.getName() == null ? "" : item.getName().trim();
            if (itemName.isEmpty()) {
                continue;
            }

            BigDecimal charge = item.getCharge() == null ? BigDecimal.ZERO : item.getCharge();
            if (charge.compareTo(BigDecimal.ZERO) < 0) {
                return badRequest("Charge cannot be negative");
            }

            AdminServiceNursePricing row = new AdminServiceNursePricing();
            row.setSection(sectionRef);
            row.setItemName(itemName);
            row.setCharge(charge);
            row.setStatus(normalizeStatus(item.getStatus()));
            row.setDisplayOrder(i);
            toSave.add(row);
        }

        List<AdminServiceNursePricing> saved = pricingRepository.saveAll(toSave);

        Map<String, Object> section = createSectionResponse(normalizedSectionKey, sectionTitle);
        List<Map<String, Object>> items = castItems(section.get("items"));
        saved.stream()
            .sorted((a, b) -> Integer.compare(a.getDisplayOrder(), b.getDisplayOrder()))
            .forEach(row -> items.add(toItemMap(row)));

        return ResponseEntity.ok(section);
    }

    @PostMapping("/section")
    public ResponseEntity<?> createOrUpdateSection(@RequestBody SectionOnlyRequest request) {
        if (request == null) {
            return badRequest("Request body is required");
        }

        String normalizedSectionKey = normalizeSectionKey(request.getSectionKey());
        if (normalizedSectionKey.isEmpty()) {
            return badRequest("sectionKey is required");
        }

        String sectionTitle = request.getSectionTitle();
        if (sectionTitle == null || sectionTitle.trim().isEmpty()) {
            return badRequest("sectionTitle is required");
        }

        AdminServiceLabNursePricingSection saved = upsertSection(normalizedSectionKey, sectionTitle.trim());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
            "id", saved.getId(),
            "sectionKey", saved.getSectionKey(),
            "title", saved.getSectionTitle()
        ));
    }

    @DeleteMapping("/section/{sectionKey}")
    @Transactional
    public ResponseEntity<?> deleteSection(@PathVariable String sectionKey) {
        String normalizedSectionKey = normalizeSectionKey(sectionKey);
        if (normalizedSectionKey.isEmpty()) {
            return badRequest("sectionKey is required");
        }

        boolean sectionExists = sectionRepository.existsBySectionKeyIgnoreCase(normalizedSectionKey);
        boolean pricingExists = pricingRepository.existsBySectionSectionKeyIgnoreCase(normalizedSectionKey);

        if (!sectionExists && !pricingExists) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Section not found"));
        }

        pricingRepository.deleteBySectionSectionKeyIgnoreCase(normalizedSectionKey);
        sectionRepository.deleteBySectionKeyIgnoreCase(normalizedSectionKey);

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/seed-defaults")
    @Transactional
    public ResponseEntity<?> seedDefaultData() {
        List<SectionSeed> defaults = defaultSectionSeeds();
        int createdSections = 0;
        int createdItems = 0;

        for (SectionSeed seed : defaults) {
            String sectionKey = normalizeSectionKey(seed.sectionKey());
            String sectionTitle = seed.sectionTitle().trim();

            if (sectionRepository.findBySectionKeyIgnoreCase(sectionKey).isEmpty()) {
                upsertSection(sectionKey, sectionTitle);
                createdSections++;
            }

            AdminServiceLabNursePricingSection sectionRef = upsertSection(sectionKey, sectionTitle);

            if (pricingRepository.findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(sectionKey).isEmpty()) {
                List<AdminServiceNursePricing> toSave = new ArrayList<>();
                for (int i = 0; i < seed.items().size(); i++) {
                    SeedItem item = seed.items().get(i);
                    AdminServiceNursePricing row = new AdminServiceNursePricing();
                    row.setSection(sectionRef);
                    row.setItemName(item.name());
                    row.setCharge(item.charge());
                    row.setStatus(normalizeStatus(item.status()));
                    row.setDisplayOrder(i);
                    toSave.add(row);
                }
                createdItems += pricingRepository.saveAll(toSave).size();
            }
        }

        return ResponseEntity.ok(Map.of(
            "message", "Default pricing seed completed",
            "createdSections", createdSections,
            "createdItems", createdItems
        ));
    }

    @PostMapping
    public ResponseEntity<?> addItem(@RequestBody CreateOrUpdateItemRequest request) {
        Optional<ResponseEntity<Map<String, Object>>> validationError = validateCreateOrUpdateRequest(request, true);
        if (validationError.isPresent()) {
            return validationError.get();
        }

        AdminServiceLabNursePricingSection sectionRef = upsertSection(normalizeSectionKey(request.getSectionKey()), request.getSectionTitle());
        AdminServiceNursePricing row = toEntity(request, new AdminServiceNursePricing(), sectionRef);
        AdminServiceNursePricing saved = pricingRepository.save(row);
        return ResponseEntity.status(HttpStatus.CREATED).body(toItemMap(saved));
    }

    @PutMapping("/item/{id}")
    public ResponseEntity<?> updateItem(@PathVariable Long id, @RequestBody CreateOrUpdateItemRequest request) {
        Optional<ResponseEntity<Map<String, Object>>> validationError = validateCreateOrUpdateRequest(request, false);
        if (validationError.isPresent()) {
            return validationError.get();
        }

        Optional<AdminServiceNursePricing> existingOpt = pricingRepository.findById(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Item not found"));
        }

        AdminServiceLabNursePricingSection sectionRef = upsertSection(normalizeSectionKey(request.getSectionKey()), request.getSectionTitle());
        AdminServiceNursePricing row = toEntity(request, existingOpt.get(), sectionRef);
        row.setId(id);
        AdminServiceNursePricing saved = pricingRepository.save(row);
        return ResponseEntity.ok(toItemMap(saved));
    }

    @DeleteMapping("/item/{id}")
    public ResponseEntity<?> deleteItem(@PathVariable Long id) {
        if (!pricingRepository.existsById(id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Item not found"));
        }
        pricingRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private Optional<ResponseEntity<Map<String, Object>>> validateCreateOrUpdateRequest(
        CreateOrUpdateItemRequest request,
        boolean requireDisplayOrder
    ) {
        if (request == null) {
            return Optional.of(badRequest("Request body is required"));
        }

        if (normalizeSectionKey(request.getSectionKey()).isEmpty()) {
            return Optional.of(badRequest("sectionKey is required"));
        }

        if (request.getSectionTitle() == null || request.getSectionTitle().trim().isEmpty()) {
            return Optional.of(badRequest("sectionTitle is required"));
        }

        if (request.getName() == null || request.getName().trim().isEmpty()) {
            return Optional.of(badRequest("name is required"));
        }

        if (request.getCharge() == null || request.getCharge().compareTo(BigDecimal.ZERO) < 0) {
            return Optional.of(badRequest("charge must be zero or positive"));
        }

        if (requireDisplayOrder && request.getDisplayOrder() == null) {
            return Optional.of(badRequest("displayOrder is required"));
        }

        return Optional.empty();
    }

    private AdminServiceNursePricing toEntity(CreateOrUpdateItemRequest request, AdminServiceNursePricing row, AdminServiceLabNursePricingSection section) {
        row.setSection(section);
        row.setItemName(request.getName().trim());
        row.setCharge(request.getCharge());
        row.setStatus(normalizeStatus(request.getStatus()));
        row.setDisplayOrder(request.getDisplayOrder() == null ? 0 : request.getDisplayOrder());
        return row;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> castItems(Object items) {
        return (List<Map<String, Object>>) items;
    }

    private Map<String, Object> createSectionResponse(String sectionKey, String sectionTitle) {
        Map<String, Object> section = new LinkedHashMap<>();
        section.put("sectionKey", sectionKey);
        section.put("title", sectionTitle);
        section.put("items", new ArrayList<Map<String, Object>>());
        return section;
    }

    private Map<String, Object> toItemMap(AdminServiceNursePricing row) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", row.getId());
        item.put("name", row.getItemName());
        item.put("charge", row.getCharge());
        item.put("status", row.getStatus());
        item.put("displayOrder", row.getDisplayOrder());
        return item;
    }

    private ResponseEntity<Map<String, Object>> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    private String normalizeSectionKey(String sectionKey) {
        if (sectionKey == null) {
            return "";
        }
        return sectionKey.trim().toLowerCase().replace(' ', '-');
    }

    private String normalizeStatus(String status) {
        if (status == null) {
            return "Active";
        }
        String trimmed = status.trim();
        if (trimmed.equalsIgnoreCase("inactive")) {
            return "Inactive";
        }
        return "Active";
    }

    private String toSectionTitleFromKey(String sectionKey) {
        String key = normalizeSectionKey(sectionKey);
        if (key.isEmpty()) {
            return "Uncategorized";
        }

        String[] parts = key.split("-");
        StringBuilder title = new StringBuilder();
        for (String part : parts) {
            if (part.isEmpty()) {
                continue;
            }
            if (title.length() > 0) {
                title.append(' ');
            }
            title.append(Character.toUpperCase(part.charAt(0)));
            if (part.length() > 1) {
                title.append(part.substring(1));
            }
        }
        return title.toString();
    }

    private List<SectionSeed> defaultSectionSeeds() {
        return Arrays.asList(
            new SectionSeed(
                "laboratory-charges",
                "Laboratory Charges",
                Arrays.asList(
                    new SeedItem("Complete Blood Count", new BigDecimal("5000.00"), "Active"),
                    new SeedItem("Urine Full Report", new BigDecimal("9000.00"), "Inactive"),
                    new SeedItem("Blood Sugar Test", new BigDecimal("11000.00"), "Active"),
                    new SeedItem("Liver Function Test", new BigDecimal("7000.00"), "Active"),
                    new SeedItem("Lipid Profile Test", new BigDecimal("8500.00"), "Active"),
                    new SeedItem("Thyroid Function Test", new BigDecimal("12000.00"), "Inactive"),
                    new SeedItem("Kidney Function Test", new BigDecimal("9500.00"), "Active"),
                    new SeedItem("Dengue Antigen Test", new BigDecimal("6000.00"), "Active"),
                    new SeedItem("Malaria Parasite Test", new BigDecimal("4500.00"), "Inactive")
                )
            ),
            new SectionSeed(
                "ward-charges",
                "Ward Charges",
                Arrays.asList(
                    new SeedItem("General Ward", new BigDecimal("5000.00"), "Active"),
                    new SeedItem("Semi-Private Ward", new BigDecimal("9000.00"), "Inactive"),
                    new SeedItem("Private Room", new BigDecimal("11000.00"), "Active"),
                    new SeedItem("ICU Bed", new BigDecimal("7000.00"), "Active")
                )
            ),
            new SectionSeed(
                "scan-charges",
                "Scan Charges",
                Arrays.asList(
                    new SeedItem("X-Ray", new BigDecimal("5000.00"), "Active"),
                    new SeedItem("CT Scan", new BigDecimal("9000.00"), "Inactive"),
                    new SeedItem("MRI Scan", new BigDecimal("11000.00"), "Active"),
                    new SeedItem("Ultrasound", new BigDecimal("7000.00"), "Active")
                )
            ),
            new SectionSeed(
                "procedure-charges",
                "Procedure Charges",
                Arrays.asList(
                    new SeedItem("Minor Surgery", new BigDecimal("5000.00"), "Active"),
                    new SeedItem("Dressing Procedure", new BigDecimal("9000.00"), "Inactive"),
                    new SeedItem("Catheter Insertion", new BigDecimal("11000.00"), "Active"),
                    new SeedItem("ECG Procedure", new BigDecimal("7000.00"), "Active")
                )
            )
        );
    }

    private AdminServiceLabNursePricingSection upsertSection(String sectionKey, String sectionTitle) {
        AdminServiceLabNursePricingSection section = sectionRepository
            .findBySectionKeyIgnoreCase(sectionKey)
            .orElseGet(AdminServiceLabNursePricingSection::new);

        section.setSectionKey(sectionKey);
        section.setSectionTitle(sectionTitle);
        return sectionRepository.save(section);
    }

    public static class SectionUpsertRequest {
        private String sectionTitle;
        private List<PricingItemRequest> items;

        public String getSectionTitle() {
            return sectionTitle;
        }

        public void setSectionTitle(String sectionTitle) {
            this.sectionTitle = sectionTitle;
        }

        public List<PricingItemRequest> getItems() {
            return items;
        }

        public void setItems(List<PricingItemRequest> items) {
            this.items = items;
        }
    }

    public static class SectionOnlyRequest {
        private String sectionKey;
        private String sectionTitle;

        public String getSectionKey() {
            return sectionKey;
        }

        public void setSectionKey(String sectionKey) {
            this.sectionKey = sectionKey;
        }

        public String getSectionTitle() {
            return sectionTitle;
        }

        public void setSectionTitle(String sectionTitle) {
            this.sectionTitle = sectionTitle;
        }
    }

    public static class PricingItemRequest {
        private String name;
        private BigDecimal charge;
        private String status;

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public BigDecimal getCharge() {
            return charge;
        }

        public void setCharge(BigDecimal charge) {
            this.charge = charge;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }
    }

    public static class CreateOrUpdateItemRequest {
        private String sectionKey;
        private String sectionTitle;
        private String name;
        private BigDecimal charge;
        private String status;
        private Integer displayOrder;

        public String getSectionKey() {
            return sectionKey;
        }

        public void setSectionKey(String sectionKey) {
            this.sectionKey = sectionKey;
        }

        public String getSectionTitle() {
            return sectionTitle;
        }

        public void setSectionTitle(String sectionTitle) {
            this.sectionTitle = sectionTitle;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public BigDecimal getCharge() {
            return charge;
        }

        public void setCharge(BigDecimal charge) {
            this.charge = charge;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }

        public Integer getDisplayOrder() {
            return displayOrder;
        }

        public void setDisplayOrder(Integer displayOrder) {
            this.displayOrder = displayOrder;
        }
    }

    private record SeedItem(String name, BigDecimal charge, String status) {}

    private record SectionSeed(String sectionKey, String sectionTitle, List<SeedItem> items) {}
}
