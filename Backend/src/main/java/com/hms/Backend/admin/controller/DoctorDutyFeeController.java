package com.hms.Backend.admin.controller;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hms.Backend.admin.model.AdminDoctorDutyFeeConfig;
import com.hms.Backend.admin.repository.AdminDoctorDutyFeeConfigRepository;

@RestController
@RequestMapping("/api/admin/doctor-duty-fee")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://127.0.0.1:*"})
public class DoctorDutyFeeController {

    private final AdminDoctorDutyFeeConfigRepository configRepository;
    private final ObjectMapper objectMapper;

    public DoctorDutyFeeController(AdminDoctorDutyFeeConfigRepository configRepository, ObjectMapper objectMapper) {
        this.configRepository = configRepository;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/doctors")
    public ResponseEntity<?> getDoctorGroups() {
        if (configRepository.count() == 0) {
            seedDefaultsInternal();
        }

        List<AdminDoctorDutyFeeConfig> rows = configRepository.findAllByOrderBySpecializationAscDoctorNameAsc();

        Map<String, List<String>> grouped = new LinkedHashMap<>();
        for (AdminDoctorDutyFeeConfig row : rows) {
            grouped.computeIfAbsent(row.getSpecialization(), ignored -> new ArrayList<>()).add(row.getDoctorName());
        }

        List<Map<String, Object>> doctorGroups = new ArrayList<>();
        for (Map.Entry<String, List<String>> entry : grouped.entrySet()) {
            doctorGroups.add(Map.of(
                "title", entry.getKey(),
                "doctors", entry.getValue()
            ));
        }

        return ResponseEntity.ok(Map.of("doctorGroups", doctorGroups));
    }

    @GetMapping("/config")
    public ResponseEntity<?> getDoctorConfig(
        @RequestParam String doctorName,
        @RequestParam String specialization
    ) {
        String normalizedDoctorName = normalizeValue(doctorName);
        String normalizedSpecialization = normalizeValue(specialization);

        if (normalizedDoctorName.isEmpty() || normalizedSpecialization.isEmpty()) {
            return badRequest("doctorName and specialization are required");
        }

        Optional<AdminDoctorDutyFeeConfig> existing = configRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normalizedDoctorName, normalizedSpecialization);

        AdminDoctorDutyFeeConfig config = existing.orElseGet(() -> {
            AdminDoctorDutyFeeConfig created = new AdminDoctorDutyFeeConfig();
            created.setDoctorName(normalizedDoctorName);
            created.setSpecialization(normalizedSpecialization);
            created.setConsultationFee(new BigDecimal("2000.00"));
            created.setFollowUpFee(new BigDecimal("1500.00"));
            created.setEmergencyFee(new BigDecimal("5000.00"));
            created.setScheduleJson(writeJson(defaultSchedule()));
            return configRepository.save(created);
        });

        return ResponseEntity.ok(toResponse(config));
    }

    @PutMapping("/config")
    @Transactional
    public ResponseEntity<?> upsertDoctorConfig(
        @RequestParam String doctorName,
        @RequestParam String specialization,
        @RequestBody DoctorDutyFeeUpsertRequest request
    ) {
        String normalizedDoctorName = normalizeValue(doctorName);
        String normalizedSpecialization = normalizeValue(specialization);

        if (normalizedDoctorName.isEmpty() || normalizedSpecialization.isEmpty()) {
            return badRequest("doctorName and specialization are required");
        }

        if (request == null || request.getSchedule() == null || !request.getSchedule().isArray()) {
            return badRequest("Request body must include schedule as an array");
        }

        BigDecimal consultationFee = toNonNegativeMoney(request.getConsultationFee(), "consultationFee");
        if (consultationFee == null) return badRequest("consultationFee must be zero or positive");

        BigDecimal followUpFee = toNonNegativeMoney(request.getFollowUpFee(), "followUpFee");
        if (followUpFee == null) return badRequest("followUpFee must be zero or positive");

        BigDecimal emergencyFee = toNonNegativeMoney(request.getEmergencyFee(), "emergencyFee");
        if (emergencyFee == null) return badRequest("emergencyFee must be zero or positive");

        AdminDoctorDutyFeeConfig config = configRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normalizedDoctorName, normalizedSpecialization)
            .orElseGet(AdminDoctorDutyFeeConfig::new);

        config.setDoctorName(normalizedDoctorName);
        config.setSpecialization(normalizedSpecialization);
        config.setConsultationFee(consultationFee);
        config.setFollowUpFee(followUpFee);
        config.setEmergencyFee(emergencyFee);
        config.setScheduleJson(writeJson(request.getSchedule()));

        AdminDoctorDutyFeeConfig saved = configRepository.save(config);
        return ResponseEntity.ok(toResponse(saved));
    }

    @PostMapping("/seed-defaults")
    public ResponseEntity<?> seedDefaults() {
        int created = seedDefaultsInternal();
        return ResponseEntity.ok(Map.of(
            "message", "Doctor duty and fee default seed completed",
            "created", created
        ));
    }

    @PostMapping("/reset-defaults")
    @Transactional
    public ResponseEntity<?> resetDefaults() {
        long removed = configRepository.count();
        configRepository.deleteAllInBatch();
        int created = seedDefaultsInternal();

        return ResponseEntity.ok(Map.of(
            "message", "Doctor duty and fee data reset to defaults",
            "removed", removed,
            "created", created
        ));
    }

    @DeleteMapping("/config")
    @Transactional
    public ResponseEntity<?> deleteDoctorConfig(
        @RequestParam String doctorName,
        @RequestParam String specialization
    ) {
        String normalizedDoctorName = normalizeValue(doctorName);
        String normalizedSpecialization = normalizeValue(specialization);

        if (normalizedDoctorName.isEmpty() || normalizedSpecialization.isEmpty()) {
            return badRequest("doctorName and specialization are required");
        }

        Optional<AdminDoctorDutyFeeConfig> existing = configRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normalizedDoctorName, normalizedSpecialization);

        if (existing.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        configRepository.delete(existing.get());
        return ResponseEntity.noContent().build();
    }

    private int seedDefaultsInternal() {
        int created = 0;
        for (DoctorGroupSeed group : defaultDoctorGroups()) {
            for (String doctorName : group.doctors()) {
                if (configRepository.existsByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(doctorName, group.title())) {
                    continue;
                }

                AdminDoctorDutyFeeConfig config = new AdminDoctorDutyFeeConfig();
                config.setDoctorName(doctorName);
                config.setSpecialization(group.title());
                config.setConsultationFee(new BigDecimal("2000.00"));
                config.setFollowUpFee(new BigDecimal("1500.00"));
                config.setEmergencyFee(new BigDecimal("5000.00"));
                config.setScheduleJson(writeJson(defaultSchedule()));
                configRepository.save(config);
                created++;
            }
        }
        return created;
    }

    private Map<String, Object> toResponse(AdminDoctorDutyFeeConfig config) {
        return Map.of(
            "id", config.getId(),
            "doctorName", config.getDoctorName(),
            "specialization", config.getSpecialization(),
            "consultationFee", config.getConsultationFee(),
            "followUpFee", config.getFollowUpFee(),
            "emergencyFee", config.getEmergencyFee(),
            "schedule", readJson(config.getScheduleJson()),
            "updatedAt", config.getUpdatedAt()
        );
    }

    private String normalizeValue(String value) {
        return value == null ? "" : value.trim();
    }

    private BigDecimal toNonNegativeMoney(BigDecimal value, String fieldName) {
        if (value == null || value.compareTo(BigDecimal.ZERO) < 0) {
            return null;
        }
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private JsonNode readJson(String json) {
        try {
            return objectMapper.readTree(json);
        } catch (Exception ex) {
            throw new IllegalStateException("Invalid stored doctor schedule JSON", ex);
        }
    }

    private String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize doctor schedule JSON", ex);
        }
    }

    private ResponseEntity<Map<String, Object>> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    private List<Map<String, Object>> defaultSchedule() {
        return Arrays.asList(
            day("Monday", Arrays.asList(slot("09:00 AM", "01:00 PM"), slot("02:00 PM", "05:00 PM")), true, false),
            day("Tuesday", Arrays.asList(slot("09:00 AM", "05:00 PM")), true, false),
            day("Wednesday", new ArrayList<>(), false, true),
            day("Thursday", Arrays.asList(slot("09:00 AM", "05:00 PM")), true, false),
            day("Friday", Arrays.asList(slot("10:00 AM", "04:00 PM")), true, false),
            day("Saturday", new ArrayList<>(), false, true),
            day("Sunday", new ArrayList<>(), false, true)
        );
    }

    private Map<String, Object> day(String day, List<Map<String, String>> slots, boolean active, boolean offDuty) {
        return Map.of(
            "day", day,
            "slots", slots,
            "active", active,
            "offDuty", offDuty
        );
    }

    private Map<String, String> slot(String from, String to) {
        return Map.of("from", from, "to", to);
    }

    private List<DoctorGroupSeed> defaultDoctorGroups() {
        return Arrays.asList(
            new DoctorGroupSeed("OPD", Arrays.asList("DR.T.PERANANTHARAJAH", "DR.S.SIVANSUTHAN", "DR.S.GHETHEESWARAN")),
            new DoctorGroupSeed("Dermatologist", Arrays.asList("DR.I.KAVITHA", "DR.S.THANUYA", "DR.S.SATHIYAREKA")),
            new DoctorGroupSeed("Neurologist", Arrays.asList("DR.M.ARAVINTHAN", "DR.S.SIVANSUTHAN", "DR.A.NARANI")),
            new DoctorGroupSeed("ENT Specialist", Arrays.asList("DR.T.PERANANTHARAJAH", "DR.S.SIVANSUTHAN", "DR.S.GHETHEESWARAN")),
            new DoctorGroupSeed("Cardiologist", Arrays.asList("Prof.T.KUMANAN", "DR.R.GAJANTHAN"))
        );
    }

    public static class DoctorDutyFeeUpsertRequest {
        private BigDecimal consultationFee;
        private BigDecimal followUpFee;
        private BigDecimal emergencyFee;
        private JsonNode schedule;

        public BigDecimal getConsultationFee() {
            return consultationFee;
        }

        public void setConsultationFee(BigDecimal consultationFee) {
            this.consultationFee = consultationFee;
        }

        public BigDecimal getFollowUpFee() {
            return followUpFee;
        }

        public void setFollowUpFee(BigDecimal followUpFee) {
            this.followUpFee = followUpFee;
        }

        public BigDecimal getEmergencyFee() {
            return emergencyFee;
        }

        public void setEmergencyFee(BigDecimal emergencyFee) {
            this.emergencyFee = emergencyFee;
        }

        public JsonNode getSchedule() {
            return schedule;
        }

        public void setSchedule(JsonNode schedule) {
            this.schedule = schedule;
        }
    }

    private record DoctorGroupSeed(String title, List<String> doctors) {}
}
