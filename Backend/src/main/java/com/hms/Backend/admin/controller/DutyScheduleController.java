package com.hms.Backend.admin.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.hms.Backend.admin.model.AdminDutySchedule;
import com.hms.Backend.admin.repository.AdminDutyScheduleRepository;

@RestController
@RequestMapping("/api/admin/duty-schedule")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://127.0.0.1:*"})
public class DutyScheduleController {

    private static final String DEFAULT_WEEK_KEY = "default";

    private final AdminDutyScheduleRepository scheduleRepository;
    private final ObjectMapper objectMapper;

    public DutyScheduleController(AdminDutyScheduleRepository scheduleRepository, ObjectMapper objectMapper) {
        this.scheduleRepository = scheduleRepository;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/{staffType}")
    public ResponseEntity<?> getByStaffType(@PathVariable String staffType, @RequestParam(required = false) String weekStart) {
        String normalizedStaffType = normalizeStaffType(staffType);
        String normalizedWeekStart = normalizeWeekStart(weekStart);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }

        Optional<AdminDutySchedule> scheduleOpt = scheduleRepository.findByStaffTypeIgnoreCase(normalizedStaffType);
        if (scheduleOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "No schedule found"));
        }

        JsonNode sections = getSectionsForWeek(scheduleOpt.get().getScheduleJson(), normalizedWeekStart);
        if (sections == null || !sections.isArray()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "No schedule found for this week"));
        }

        return buildScheduleResponse(scheduleOpt.get(), sections, normalizedWeekStart);
    }

    @PutMapping("/{staffType}")
    public ResponseEntity<?> upsertByStaffType(
        @PathVariable String staffType,
        @RequestParam(required = false) String weekStart,
        @RequestBody JsonNode sections
    ) {
        String normalizedStaffType = normalizeStaffType(staffType);
        String normalizedWeekStart = normalizeWeekStart(weekStart);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }

        if (sections == null || !sections.isArray()) {
            return badRequest("Request body must be a JSON array of sections");
        }

        AdminDutySchedule schedule = scheduleRepository
            .findByStaffTypeIgnoreCase(normalizedStaffType)
            .orElseGet(AdminDutySchedule::new);

        ObjectNode weeklySchedules = toWeeklyScheduleObject(
            schedule.getScheduleJson() == null ? null : readSections(schedule.getScheduleJson())
        );
        weeklySchedules.set(normalizedWeekStart, sections);

        schedule.setStaffType(normalizedStaffType);
        schedule.setScheduleJson(weeklySchedules.toString());

        AdminDutySchedule saved = scheduleRepository.save(schedule);
        return buildScheduleResponse(saved, sections, normalizedWeekStart);
    }

    @PostMapping("/seed-defaults/{staffType}")
    public ResponseEntity<?> seedDefaults(
        @PathVariable String staffType,
        @RequestParam(required = false) String weekStart
    ) {
        String normalizedStaffType = normalizeStaffType(staffType);
        String normalizedWeekStart = normalizeWeekStart(weekStart);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }

        AdminDutySchedule schedule = scheduleRepository
            .findByStaffTypeIgnoreCase(normalizedStaffType)
            .orElseGet(AdminDutySchedule::new);

        JsonNode existingRoot = schedule.getScheduleJson() == null ? null : readSections(schedule.getScheduleJson());
        ObjectNode weeklySchedules = toWeeklyScheduleObject(existingRoot);
        JsonNode existingWeek = weeklySchedules.get(normalizedWeekStart);

        if (existingWeek != null && existingWeek.isArray() && existingWeek.size() > 0) {
            schedule.setStaffType(normalizedStaffType);
            if (schedule.getScheduleJson() == null) {
                schedule.setScheduleJson(weeklySchedules.toString());
                schedule = scheduleRepository.save(schedule);
            }
            return buildScheduleResponse(schedule, existingWeek, normalizedWeekStart);
        }

        JsonNode seededSections = objectMapper.valueToTree(defaultSectionsForStaff(normalizedStaffType));
        weeklySchedules.set(normalizedWeekStart, seededSections);

        schedule.setStaffType(normalizedStaffType);
        schedule.setScheduleJson(weeklySchedules.toString());

        AdminDutySchedule saved = scheduleRepository.save(schedule);
        return buildScheduleResponse(saved, seededSections, normalizedWeekStart);
    }

    @GetMapping
    public ResponseEntity<?> getAll() {
        List<Map<String, Object>> items = scheduleRepository.findAll().stream().map(this::toScheduleMap).toList();
        return ResponseEntity.ok(items);
    }

    @DeleteMapping("/{staffType}")
    public ResponseEntity<?> deleteByStaffType(@PathVariable String staffType) {
        String normalizedStaffType = normalizeStaffType(staffType);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }

        if (!scheduleRepository.existsByStaffTypeIgnoreCase(normalizedStaffType)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "No schedule found"));
        }

        scheduleRepository.deleteByStaffTypeIgnoreCase(normalizedStaffType);
        return ResponseEntity.noContent().build();
    }

    private ResponseEntity<?> buildScheduleResponse(AdminDutySchedule schedule, JsonNode sections, String weekStart) {
        try {
            return ResponseEntity.ok(toScheduleMap(schedule, sections, weekStart));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "Failed to parse stored schedule", "error", ex.getMessage()));
        }
    }

    private Map<String, Object> toScheduleMap(AdminDutySchedule schedule) {
        Map<String, Object> response = new HashMap<>();
        response.put("id", schedule.getId());
        response.put("staffType", schedule.getStaffType());
        response.put("weeklySchedules", readSections(schedule.getScheduleJson()));
        response.put("updatedAt", schedule.getUpdatedAt());
        return response;
    }

    private Map<String, Object> toScheduleMap(AdminDutySchedule schedule, JsonNode sections, String weekStart) {
        Map<String, Object> response = new HashMap<>();
        response.put("id", schedule.getId());
        response.put("staffType", schedule.getStaffType());
        response.put("sections", sections);
        response.put("weekStart", weekStart);
        response.put("updatedAt", schedule.getUpdatedAt());
        return response;
    }

    private JsonNode getSectionsForWeek(String scheduleJson, String weekStart) {
        JsonNode root = readSections(scheduleJson);
        if (root.isArray()) {
            return root;
        }

        if (!root.isObject()) {
            return null;
        }

        JsonNode weekSections = root.get(weekStart);
        if (weekSections == null && !DEFAULT_WEEK_KEY.equals(weekStart)) {
            weekSections = root.get(DEFAULT_WEEK_KEY);
        }

        return weekSections;
    }

    private ObjectNode toWeeklyScheduleObject(JsonNode root) {
        ObjectNode weeklySchedules = objectMapper.createObjectNode();

        if (root == null || root.isNull()) {
            return weeklySchedules;
        }

        if (root.isObject()) {
            weeklySchedules.setAll((ObjectNode) root.deepCopy());
            return weeklySchedules;
        }

        if (root.isArray()) {
            weeklySchedules.set(DEFAULT_WEEK_KEY, root);
        }

        return weeklySchedules;
    }

    private JsonNode readSections(String scheduleJson) {
        try {
            return objectMapper.readTree(scheduleJson);
        } catch (Exception ex) {
            throw new IllegalStateException("Invalid stored schedule JSON", ex);
        }
    }

    private ResponseEntity<Map<String, Object>> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    private String normalizeStaffType(String staffType) {
        return staffType == null ? "" : staffType.trim();
    }

    private String normalizeWeekStart(String weekStart) {
        if (weekStart == null || weekStart.trim().isEmpty()) {
            return DEFAULT_WEEK_KEY;
        }
        return weekStart.trim();
    }

    private List<Map<String, Object>> defaultSectionsForStaff(String staffType) {
        if ("Receptionists".equalsIgnoreCase(staffType)) {
            return Arrays.asList(
                section(
                    "Registration & Appointment Desk",
                    Arrays.asList(shift("Morning Shift", "07:00 AM - 03:00 PM", emptyStaffByDay()))
                ),
                section(
                    "Inpatient Admission Desk",
                    Arrays.asList(shift("General Shift", "09:00 AM - 05:00 PM", emptyStaffByDay()))
                ),
                section(
                    "Billing & Payments Counter",
                    Arrays.asList(shift("Evening Shift", "03:00 PM - 11:00 PM", emptyStaffByDay()))
                )
            );
        }

        if ("Lab Technicians".equalsIgnoreCase(staffType)) {
            return Arrays.asList(
                section(
                    "Sample Collection & Registration",
                    Arrays.asList(shift("Morning Shift", "07:00 AM - 03:00 PM", emptyStaffByDay()))
                ),
                section(
                    "Laboratory Testing & Analysis",
                    Arrays.asList(
                        shift("Morning Shift", "07:00 AM - 03:00 PM", emptyStaffByDay()),
                        shift("Evening Shift", "03:00 PM - 11:00 PM", emptyStaffByDay())
                    )
                ),
                section(
                    "Report Processing & Verification",
                    Arrays.asList(shift("General Shift", "09:00 AM - 05:00 PM", emptyStaffByDay()))
                )
            );
        }

        if ("Pharmacists".equalsIgnoreCase(staffType)) {
            return Arrays.asList(
                section(
                    "Prescription Dispensing Counter",
                    Arrays.asList(
                        shift("Morning Shift", "07:00 AM - 03:00 PM", emptyStaffByDay()),
                        shift("Evening Shift", "03:00 PM - 11:00 PM", emptyStaffByDay())
                    )
                ),
                section(
                    "Pharmacy Inventory & Stock Management",
                    Arrays.asList(shift("General Shift", "09:00 AM - 05:00 PM", emptyStaffByDay()))
                ),
                section(
                    "Inpatient Medication Distribution",
                    Arrays.asList(shift("Night Shift", "11:00 PM - 07:00 AM", emptyStaffByDay()))
                )
            );
        }

        return Arrays.asList(
            section(
                "Outpatient Department (OPD)",
                Arrays.asList(
                    shift(
                        "Morning Shift",
                        "07:00 AM - 03:00 PM",
                        staffByDay(
                            listOf("N14", "N15", "N05"),
                            listOf("N07", "N09"),
                            listOf("N03", "N54"),
                            listOf("N11", "N54"),
                            listOf("N12", "N11", "N07"),
                            listOf("N20")
                        )
                    ),
                    shift(
                        "Evening Shift",
                        "03:00 PM - 11:00 PM",
                        staffByDay(
                            listOf("N54"),
                            listOf("N05", "N15"),
                            listOf("N18", "N15"),
                            listOf("N07", "N15"),
                            listOf("N20", "N14", "N03"),
                            listOf("N15")
                        )
                    )
                )
            ),
            section(
                "Intensive Care (Ward 1)",
                Arrays.asList(
                    shift(
                        "Night Shift",
                        "11:00 PM - 07:00 AM",
                        staffByDay(
                            listOf("N11", "N20"),
                            listOf("N18"),
                            listOf("N14"),
                            listOf("N07", "N12"),
                            listOf("N19"),
                            listOf("N12", "N07")
                        )
                    )
                )
            ),
            section(
                "Pediatric Ward (Ward 2)",
                Arrays.asList(shift("General Shift", "09:00 AM - 05:00 PM", emptyStaffByDay()))
            )
        );
    }

    private Map<String, Object> section(String title, List<Map<String, Object>> shifts) {
        Map<String, Object> section = new LinkedHashMap<>();
        section.put("title", title);
        section.put("badge", "Draft Mode");
        section.put("dotColor", "bg-amber-400");
        section.put("shifts", shifts);
        return section;
    }

    private Map<String, Object> shift(String label, String time, List<List<String>> staffByDay) {
        Map<String, Object> shift = new LinkedHashMap<>();
        shift.put("label", label);
        shift.put("time", time);
        shift.put("staffByDay", staffByDay);
        return shift;
    }

    private List<List<String>> emptyStaffByDay() {
        List<List<String>> days = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            days.add(new ArrayList<>());
        }
        return days;
    }

    private List<List<String>> staffByDay(
        List<String> monday,
        List<String> tuesday,
        List<String> wednesday,
        List<String> thursday,
        List<String> friday,
        List<String> saturday
    ) {
        return new ArrayList<>(Arrays.asList(monday, tuesday, wednesday, thursday, friday, saturday));
    }

    private List<String> listOf(String... staffIds) {
        return new ArrayList<>(Arrays.asList(staffIds));
    }
}
