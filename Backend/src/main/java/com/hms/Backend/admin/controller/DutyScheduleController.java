package com.hms.Backend.admin.controller;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.hms.Backend.admin.model.AdminDutyScheduleShift;
import com.hms.Backend.admin.model.AdminDutyScheduleUnit;
import com.hms.Backend.admin.model.AdminDutyScheduleWeek;
import com.hms.Backend.admin.model.AdminDutyShiftAssignment;
import com.hms.Backend.admin.repository.AdminDutyScheduleWeekRepository;

@RestController
@RequestMapping("/api/admin/duty-schedule")
public class DutyScheduleController {

    private final AdminDutyScheduleWeekRepository weekRepository;
    private final com.hms.Backend.admin.repository.AdminDutyShiftAssignmentRepository assignmentRepository;
    private final ObjectMapper objectMapper;

    public DutyScheduleController(
            AdminDutyScheduleWeekRepository weekRepository, 
            com.hms.Backend.admin.repository.AdminDutyShiftAssignmentRepository assignmentRepository,
            ObjectMapper objectMapper) {
        this.weekRepository = weekRepository;
        this.assignmentRepository = assignmentRepository;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/{staffType}")
    public ResponseEntity<?> getByStaffType(@PathVariable String staffType, @RequestParam(required = false) String weekStart) {
        String normalizedStaffType = normalizeStaffType(staffType);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }

        LocalDate startDate = parseWeekStart(weekStart);
        Optional<AdminDutyScheduleWeek> weekOpt = weekRepository.findByStaffTypeIgnoreCaseAndWeekStartDate(normalizedStaffType, startDate);
        if (weekOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "No schedule found for this week"));
        }

        return buildScheduleResponse(weekOpt.get(), weekStart);
    }

    @PutMapping("/{staffType}")
    public ResponseEntity<?> upsertByStaffType(
        @PathVariable String staffType,
        @RequestParam(required = false) String weekStart,
        @RequestBody JsonNode sections
    ) {
        String normalizedStaffType = normalizeStaffType(staffType);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }

        if (sections == null || !sections.isArray()) {
            return badRequest("Request body must be a JSON array of sections");
        }

        LocalDate startDate = parseWeekStart(weekStart);

        AdminDutyScheduleWeek week = weekRepository
            .findByStaffTypeIgnoreCaseAndWeekStartDate(normalizedStaffType, startDate)
            .orElseGet(() -> {
                AdminDutyScheduleWeek newWeek = new AdminDutyScheduleWeek();
                newWeek.setStaffType(normalizedStaffType);
                newWeek.setWeekStartDate(startDate);
                newWeek.setWeekEndDate(startDate.plusDays(6));
                return newWeek;
            });

        updateWeekEntitiesFromJson(week, (ArrayNode) sections);

        AdminDutyScheduleWeek saved = weekRepository.save(week);
        return buildScheduleResponse(saved, weekStart);
    }

    @PostMapping("/seed-defaults/{staffType}")
    public ResponseEntity<?> seedDefaults(
        @PathVariable String staffType,
        @RequestParam(required = false) String weekStart
    ) {
        String normalizedStaffType = normalizeStaffType(staffType);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }

        LocalDate startDate = parseWeekStart(weekStart);

        Optional<AdminDutyScheduleWeek> weekOpt = weekRepository.findByStaffTypeIgnoreCaseAndWeekStartDate(normalizedStaffType, startDate);
        
        if (weekOpt.isPresent() && !weekOpt.get().getUnits().isEmpty()) {
            return buildScheduleResponse(weekOpt.get(), weekStart);
        }

        AdminDutyScheduleWeek week = weekOpt.orElseGet(() -> {
            AdminDutyScheduleWeek newWeek = new AdminDutyScheduleWeek();
            newWeek.setStaffType(normalizedStaffType);
            newWeek.setWeekStartDate(startDate);
            newWeek.setWeekEndDate(startDate.plusDays(6));
            return newWeek;
        });

        JsonNode seededSections = objectMapper.valueToTree(defaultSectionsForStaff(normalizedStaffType));
        updateWeekEntitiesFromJson(week, (ArrayNode) seededSections);

        AdminDutyScheduleWeek saved = weekRepository.save(week);
        return buildScheduleResponse(saved, weekStart);
    }

    @GetMapping
    public ResponseEntity<?> getAll() {
        List<Map<String, Object>> items = weekRepository.findAll().stream().map(week -> {
            Map<String, Object> response = new HashMap<>();
            response.put("id", week.getId());
            response.put("staffType", week.getStaffType());
            response.put("weekStartDate", week.getWeekStartDate());
            response.put("sections", mapWeekToSectionsList(week));
            response.put("updatedAt", week.getUpdatedAt());
            return response;
        }).toList();
        return ResponseEntity.ok(items);
    }

    @DeleteMapping("/{staffType}")
    public ResponseEntity<?> deleteByStaffType(@PathVariable String staffType) {
        String normalizedStaffType = normalizeStaffType(staffType);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }
        
        weekRepository.deleteByStaffTypeIgnoreCase(normalizedStaffType);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{staffType}/sections")
    public ResponseEntity<?> deleteSectionAcrossWeeks(
        @PathVariable String staffType,
        @RequestParam String title
    ) {
        String normalizedStaffType = normalizeStaffType(staffType);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }
        if (title == null || title.trim().isEmpty()) {
            return badRequest("title is required");
        }

        List<AdminDutyScheduleWeek> weeks = weekRepository.findByStaffTypeIgnoreCase(normalizedStaffType);
        for (AdminDutyScheduleWeek week : weeks) {
            boolean removed = week.getUnits().removeIf(unit -> unit.getUnitName().equalsIgnoreCase(title.trim()));
            if (removed) {
                weekRepository.save(week);
            }
        }

        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{staffType}/rooms")
    public ResponseEntity<?> deleteRoomAcrossWeeks(
        @PathVariable String staffType,
        @RequestParam String sectionTitle,
        @RequestParam String roomName
    ) {
        String normalizedStaffType = normalizeStaffType(staffType);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }
        if (sectionTitle == null || sectionTitle.trim().isEmpty()) {
            return badRequest("sectionTitle is required");
        }
        if (roomName == null || roomName.trim().isEmpty()) {
            return badRequest("roomName is required");
        }

        List<AdminDutyScheduleWeek> weeks = weekRepository.findByStaffTypeIgnoreCase(normalizedStaffType);
        for (AdminDutyScheduleWeek week : weeks) {
            Optional<AdminDutyScheduleUnit> unitOpt = week.getUnits().stream()
                .filter(u -> u.getUnitName().equalsIgnoreCase(sectionTitle.trim()))
                .findFirst();
            
            if (unitOpt.isPresent()) {
                AdminDutyScheduleUnit unit = unitOpt.get();
                boolean removed = unit.getShifts().removeIf(shift -> 
                    (shift.getRoomName() != null && shift.getRoomName().equalsIgnoreCase(roomName.trim())) ||
                    (roomName.equalsIgnoreCase("General") && (shift.getRoomName() == null || shift.getRoomName().isEmpty()))
                );
                if (removed) {
                    weekRepository.save(week);
                }
            }
        }

        return ResponseEntity.noContent().build();
    }

    private void updateWeekEntitiesFromJson(AdminDutyScheduleWeek week, ArrayNode sections) {
        week.getUnits().clear();
        
        for (int i = 0; i < sections.size(); i++) {
            JsonNode sectionNode = sections.get(i);
            
            AdminDutyScheduleUnit unit = new AdminDutyScheduleUnit();
            unit.setScheduleWeek(week);
            unit.setUnitName(sectionNode.path("title").asText(""));
            unit.setBadge(sectionNode.path("badge").asText(""));
            unit.setDotColor(sectionNode.path("dotColor").asText(""));
            unit.setDisplayOrder(i);
            
            JsonNode shiftsNode = sectionNode.path("shifts");
            if (shiftsNode.isArray()) {
                for (int j = 0; j < shiftsNode.size(); j++) {
                    JsonNode shiftNode = shiftsNode.get(j);
                    String time = shiftNode.path("time").asText("");
                    String[] times = time.split(" - ");
                    String startTime = times.length > 0 ? times[0] : "";
                    String endTime = times.length > 1 ? times[1] : "";
                    
                    AdminDutyScheduleShift shift = new AdminDutyScheduleShift();
                    shift.setUnit(unit);
                    shift.setShiftLabel(shiftNode.path("label").asText(""));
                    shift.setRoomName(shiftNode.path("roomName").asText(""));
                    shift.setStartTime(startTime);
                    shift.setEndTime(endTime);
                    shift.setDisplayOrder(j);
                    
                    JsonNode staffByDayNode = shiftNode.path("staffByDay");
                    if (staffByDayNode.isArray()) {
                        for (int k = 0; k < staffByDayNode.size(); k++) {
                            JsonNode dayStaffNode = staffByDayNode.get(k);
                            if (dayStaffNode.isArray()) {
                                LocalDate dutyDate = week.getWeekStartDate().plusDays(k);
                                for (JsonNode staffNode : dayStaffNode) {
                                    AdminDutyShiftAssignment assignment = new AdminDutyShiftAssignment();
                                    assignment.setShift(shift);
                                    assignment.setDutyDate(dutyDate);
                                    assignment.setStaffId(staffNode.asText());
                                    shift.getAssignments().add(assignment);
                                }
                            }
                        }
                    }
                    unit.getShifts().add(shift);
                }
            }
            week.getUnits().add(unit);
        }
    }

    private ResponseEntity<?> buildScheduleResponse(AdminDutyScheduleWeek week, String weekStart) {
        try {
            Map<String, Object> response = new HashMap<>();
            response.put("id", week.getId());
            response.put("staffType", week.getStaffType());
            response.put("sections", mapWeekToSectionsList(week));
            response.put("weekStart", weekStart);
            response.put("updatedAt", week.getUpdatedAt());
            return ResponseEntity.ok(response);
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "Failed to parse stored schedule", "error", ex.getMessage()));
        }
    }

    private List<Map<String, Object>> mapWeekToSectionsList(AdminDutyScheduleWeek week) {
        List<Map<String, Object>> sections = new ArrayList<>();
        
        for (AdminDutyScheduleUnit unit : week.getUnits()) {
            Map<String, Object> sectionMap = new LinkedHashMap<>();
            sectionMap.put("title", unit.getUnitName());
            sectionMap.put("badge", unit.getBadge());
            sectionMap.put("dotColor", unit.getDotColor());
            
            List<Map<String, Object>> shiftsList = new ArrayList<>();
            for (AdminDutyScheduleShift shift : unit.getShifts()) {
                Map<String, Object> shiftMap = new LinkedHashMap<>();
                shiftMap.put("label", shift.getShiftLabel());
                shiftMap.put("roomName", shift.getRoomName() != null ? shift.getRoomName() : "");
                
                String timeStr = shift.getStartTime();
                if (shift.getEndTime() != null && !shift.getEndTime().isEmpty()) {
                    timeStr += " - " + shift.getEndTime();
                }
                shiftMap.put("time", timeStr);
                
                List<List<String>> staffByDay = emptyStaffByDay();
                for (AdminDutyShiftAssignment assignment : shift.getAssignments()) {
                    long dayIndex = ChronoUnit.DAYS.between(week.getWeekStartDate(), assignment.getDutyDate());
                    if (dayIndex >= 0 && dayIndex < 6) {
                        staffByDay.get((int) dayIndex).add(assignment.getStaffId());
                    }
                }
                shiftMap.put("staffByDay", staffByDay);
                shiftsList.add(shiftMap);
            }
            sectionMap.put("shifts", shiftsList);
            sections.add(sectionMap);
        }
        
        return sections;
    }

    private ResponseEntity<Map<String, Object>> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    private String normalizeStaffType(String staffType) {
        return staffType == null ? "" : staffType.trim();
    }

    private LocalDate parseWeekStart(String weekStart) {
        if (weekStart == null || weekStart.trim().isEmpty() || "default".equals(weekStart)) {
            return LocalDate.now();
        }
        try {
            return LocalDate.parse(weekStart.trim());
        } catch (DateTimeParseException e) {
            return LocalDate.now();
        }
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
                    shift("Morning Shift", "07:00 AM - 03:00 PM", emptyStaffByDay()),
                    shift("Evening Shift", "03:00 PM - 11:00 PM", emptyStaffByDay())
                )
            ),
            section(
                "Intensive Care (Ward 1)",
                Arrays.asList(
                    shift("Night Shift", "11:00 PM - 07:00 AM", emptyStaffByDay())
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

}

