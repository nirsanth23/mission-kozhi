package com.hms.Backend.admin.controller;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.time.LocalDate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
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
import com.hms.Backend.admin.model.AdminDoctorDutyDay;
import com.hms.Backend.admin.model.AdminDoctorDutySlot;
import com.hms.Backend.admin.model.AdminDoctorFeeConfig;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.model.AdminDoctorSlotOverride;
import com.hms.Backend.admin.repository.AdminDoctorFeeConfigRepository;
import com.hms.Backend.admin.repository.AdminDoctorSlotOverrideRepository;
import com.hms.Backend.admin.repository.DoctorRepository;

@RestController
@RequestMapping("/api/admin/doctor-duty-fee")
public class DoctorDutyFeeController {

    private final AdminDoctorFeeConfigRepository configRepository;
    private final DoctorRepository doctorRepository;
    private final AdminDoctorSlotOverrideRepository overrideRepository;
    private final ObjectMapper objectMapper;
    private static final Logger log = LoggerFactory.getLogger(DoctorDutyFeeController.class);

    // Day ordering map for sorting
    private static final List<String> DAY_ORDER = Arrays.asList(
        "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
    );

    public DoctorDutyFeeController(AdminDoctorFeeConfigRepository configRepository, 
                                   DoctorRepository doctorRepository, 
                                   AdminDoctorSlotOverrideRepository overrideRepository,
                                   ObjectMapper objectMapper) {
        this.configRepository = configRepository;
        this.doctorRepository = doctorRepository;
        this.overrideRepository = overrideRepository;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/doctors")
    public ResponseEntity<?> getDoctorGroups() {
        log.info("Fetching doctor groups for duty settings...");
        // Fetch real doctors from the doctors table
        List<Doctor> allDoctors = doctorRepository.findAll();
        log.info("Found {} doctors in database", allDoctors.size());

        Map<String, List<String>> grouped = new LinkedHashMap<>();
        // Group doctors by specialization
        for (Doctor doc : allDoctors) {
            String specialization = doc.getSpecialization() != null ? doc.getSpecialization() : "General";
            grouped.computeIfAbsent(specialization, ignored -> new ArrayList<>()).add(doc.getName());
        }

        List<Map<String, Object>> doctorGroups = new ArrayList<>();
        for (Map.Entry<String, List<String>> entry : grouped.entrySet()) {
            Map<String, Object> groupObj = new LinkedHashMap<>();
            groupObj.put("title", entry.getKey());
            groupObj.put("doctors", entry.getValue());
            doctorGroups.add(groupObj);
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

        Optional<AdminDoctorFeeConfig> existing = configRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normalizedDoctorName, normalizedSpecialization);

        AdminDoctorFeeConfig config = existing.orElseGet(() -> {
            AdminDoctorFeeConfig created = new AdminDoctorFeeConfig();
            created.setDoctorName(normalizedDoctorName);
            created.setSpecialization(normalizedSpecialization);
            created.setConsultationFee(new BigDecimal("2000.00"));
            created.setFollowUpFee(new BigDecimal("1500.00"));
            created.setEmergencyFee(new BigDecimal("5000.00"));
            applyScheduleJson(created, objectMapper.valueToTree(defaultSchedule()));
            return configRepository.save(created);
        });

        Map<String, Object> resp = toResponse(config);
        doctorRepository.findByNameContainingIgnoreCaseOrDoctorIdContainingIgnoreCase(config.getDoctorName(), "")
            .stream().findFirst().ifPresent(d -> resp.put("doctorEntityId", d.getId()));
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/all-configs")
    public ResponseEntity<?> getAllDoctorConfigs() {
        log.info("Fetching all doctor duty configurations...");
        List<Doctor> allDoctors = doctorRepository.findAll();
        List<Map<String, Object>> responses = new ArrayList<>();

        for (Doctor doc : allDoctors) {
            String name = doc.getName();
            String spec = doc.getSpecialization() != null ? doc.getSpecialization() : "General";

            Optional<AdminDoctorFeeConfig> existing = configRepository
                .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(name, spec);

            AdminDoctorFeeConfig config = existing.orElseGet(() -> {
                AdminDoctorFeeConfig def = new AdminDoctorFeeConfig();
                def.setDoctorName(name);
                def.setSpecialization(spec);
                def.setConsultationFee(new BigDecimal("2000.00"));
                def.setFollowUpFee(new BigDecimal("1500.00"));
                def.setEmergencyFee(new BigDecimal("5000.00"));
                applyScheduleJson(def, objectMapper.valueToTree(defaultSchedule()));
                return def;
            });

            Map<String, Object> resp = toResponse(config);
            resp.put("doctorEntityId", doc.getId());
            responses.add(resp);
        }

        return ResponseEntity.ok(responses);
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

        AdminDoctorFeeConfig config = configRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normalizedDoctorName, normalizedSpecialization)
            .orElseGet(AdminDoctorFeeConfig::new);

        config.setDoctorName(normalizedDoctorName);
        config.setSpecialization(normalizedSpecialization);
        config.setConsultationFee(consultationFee);
        config.setFollowUpFee(followUpFee);
        config.setEmergencyFee(emergencyFee);
        
        // Convert incoming JSON into 3-table entity relations
        applyScheduleJson(config, request.getSchedule());

        AdminDoctorFeeConfig saved = configRepository.save(config);
        Map<String, Object> resp = toResponse(saved);
        doctorRepository.findByNameContainingIgnoreCaseOrDoctorIdContainingIgnoreCase(saved.getDoctorName(), "")
            .stream().findFirst().ifPresent(d -> resp.put("doctorEntityId", d.getId()));
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/seed-defaults")
    public ResponseEntity<?> seedDefaults() {
        return ResponseEntity.ok(Map.of("message", "Seeding is now disabled to use real database doctors"));
    }

    @PostMapping("/reset-defaults")
    @Transactional
    public ResponseEntity<?> resetDefaults() {
        long removed = configRepository.count();
        configRepository.deleteAllInBatch();
        return ResponseEntity.ok(Map.of(
            "message", "Doctor configs reset (real doctor list remains)",
            "removed", removed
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

        Optional<AdminDoctorFeeConfig> existing = configRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normalizedDoctorName, normalizedSpecialization);

        if (existing.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        configRepository.delete(existing.get());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/override")
    @Transactional
    public ResponseEntity<?> toggleSlotOverride(
        @RequestParam String doctorName,
        @RequestParam String specialization,
        @RequestParam String date, // "YYYY-MM-DD"
        @RequestParam String startTime,
        @RequestParam String endTime,
        @RequestParam boolean isOff
    ) {
        String nDoctorName = normalizeValue(doctorName);
        String nSpec = normalizeValue(specialization);
        LocalDate overrideDate = LocalDate.parse(date);

        if (nDoctorName.isEmpty() || nSpec.isEmpty()) {
            return badRequest("doctorName and specialization are required");
        }

        Optional<AdminDoctorSlotOverride> existing = overrideRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndOverrideDateAndStartTimeAndEndTime(
                nDoctorName, nSpec, overrideDate, startTime, endTime
            );

        if (existing.isPresent()) {
            AdminDoctorSlotOverride override = existing.get();
            override.setIsOff(isOff);
            overrideRepository.save(override);
            return ResponseEntity.ok(Map.of("message", "Override updated", "status", isOff));
        } else {
            AdminDoctorSlotOverride override = new AdminDoctorSlotOverride();
            override.setDoctorName(nDoctorName);
            override.setSpecialization(nSpec);
            override.setOverrideDate(overrideDate);
            override.setStartTime(startTime);
            override.setEndTime(endTime);
            override.setIsOff(isOff);
            overrideRepository.save(override);
            return ResponseEntity.ok(Map.of("message", "Override created", "status", isOff));
        }
    }

    @GetMapping("/overrides")
    public ResponseEntity<?> getOverrides(
        @RequestParam String doctorName,
        @RequestParam String specialization,
        @RequestParam String startDate, 
        @RequestParam String endDate
    ) {
        String nDoctorName = normalizeValue(doctorName);
        String nSpec = normalizeValue(specialization);
        LocalDate sDate = LocalDate.parse(startDate);
        LocalDate eDate = LocalDate.parse(endDate);

        if (nDoctorName.isEmpty() || nSpec.isEmpty()) {
            return badRequest("doctorName and specialization are required");
        }

        List<AdminDoctorSlotOverride> overrides = overrideRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndOverrideDateBetween(
                nDoctorName, nSpec, sDate, eDate
            );

        List<Map<String, Object>> response = overrides.stream().map(o -> {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("date", o.getOverrideDate().toString());
            map.put("startTime", o.getStartTime());
            map.put("endTime", o.getEndTime());
            map.put("isOff", o.getIsOff());
            return map;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }

    // Helper to map JSON Array into Entities
    private void applyScheduleJson(AdminDoctorFeeConfig config, JsonNode scheduleArray) {
        if (scheduleArray == null || !scheduleArray.isArray()) return;

        List<AdminDoctorDutyDay> dutyDays = new ArrayList<>();

        for (JsonNode dayNode : scheduleArray) {
            String dayName = dayNode.path("day").asText("");
            boolean active = dayNode.path("active").asBoolean(true);
            boolean offDuty = dayNode.path("offDuty").asBoolean(false);

            AdminDoctorDutyDay dutyDay = new AdminDoctorDutyDay();
            dutyDay.setDayOfWeek(dayName);
            dutyDay.setActive(active);
            dutyDay.setOffDuty(offDuty);

            JsonNode slotsNode = dayNode.path("slots");
            if (slotsNode.isArray()) {
                List<AdminDoctorDutySlot> slots = new ArrayList<>();
                for (JsonNode slotNode : slotsNode) {
                    String from = slotNode.path("from").asText("");
                    String to = slotNode.path("to").asText("");
                    if (!from.isEmpty() && !to.isEmpty()) {
                        AdminDoctorDutySlot slot = new AdminDoctorDutySlot();
                        slot.setStartTime(from);
                        slot.setEndTime(to);
                        slot.setMaxSlots(slotNode.path("maxSlots").asInt(10));
                        slot.setActive(slotNode.path("active").asBoolean(true));
                        slots.add(slot);
                    }
                }
                dutyDay.setSlots(slots);
            }
            dutyDays.add(dutyDay);
        }

        config.setDutyDays(dutyDays);
    }

    private Map<String, Object> toResponse(AdminDoctorFeeConfig config) {
        List<Map<String, Object>> scheduleList = new ArrayList<>();

        List<AdminDoctorDutyDay> sortedDays = new ArrayList<>(config.getDutyDays());
        sortedDays.sort((d1, d2) -> {
            int idx1 = DAY_ORDER.indexOf(d1.getDayOfWeek());
            int idx2 = DAY_ORDER.indexOf(d2.getDayOfWeek());
            return Integer.compare(idx1 == -1 ? 99 : idx1, idx2 == -1 ? 99 : idx2);
        });

        for (AdminDoctorDutyDay day : sortedDays) {
            List<Map<String, Object>> slots = new ArrayList<>();
            for (AdminDoctorDutySlot slot : day.getSlots()) {
                Map<String, Object> slotMap = new LinkedHashMap<>();
                slotMap.put("from", slot.getStartTime());
                slotMap.put("to", slot.getEndTime());
                slotMap.put("maxSlots", slot.getMaxSlots() != null ? slot.getMaxSlots() : 10);
                slotMap.put("active", slot.getActive());
                slots.add(slotMap);
            }

            Map<String, Object> dayMap = new LinkedHashMap<>();
            dayMap.put("day", day.getDayOfWeek());
            dayMap.put("active", day.isActive());
            dayMap.put("offDuty", day.isOffDuty());
            dayMap.put("slots", slots);
            scheduleList.add(dayMap);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("id", config.getId());
        response.put("doctorName", config.getDoctorName());
        response.put("specialization", config.getSpecialization());
        response.put("consultationFee", config.getConsultationFee());
        response.put("followUpFee", config.getFollowUpFee());
        response.put("emergencyFee", config.getEmergencyFee());
        response.put("schedule", scheduleList);
        response.put("updatedAt", config.getUpdatedAt());
        return response;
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

    private ResponseEntity<Map<String, Object>> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    private List<Map<String, Object>> defaultSchedule() {
        return Arrays.asList(
            day("Monday", new ArrayList<>(), false, true),
            day("Tuesday", new ArrayList<>(), false, true),
            day("Wednesday", new ArrayList<>(), false, true),
            day("Thursday", new ArrayList<>(), false, true),
            day("Friday", new ArrayList<>(), false, true),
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


    // Default seeds removed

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

