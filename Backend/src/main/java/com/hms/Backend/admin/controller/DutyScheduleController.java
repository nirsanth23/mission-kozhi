package com.hms.Backend.admin.controller;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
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
    private final com.hms.Backend.admin.repository.AdminDoctorFeeConfigRepository doctorFeeRepository;
    private final ObjectMapper objectMapper;

    @Autowired
    private com.hms.Backend.admin.repository.NurseRepository nurseRepository;

    public DutyScheduleController(
            AdminDutyScheduleWeekRepository weekRepository, 
            com.hms.Backend.admin.repository.AdminDoctorFeeConfigRepository doctorFeeRepository,
            com.hms.Backend.admin.repository.NurseRepository nurseRepository,
            ObjectMapper objectMapper) {
        this.weekRepository = weekRepository;
        this.doctorFeeRepository = doctorFeeRepository;
        this.nurseRepository = nurseRepository;
        this.objectMapper = objectMapper;
    }

    @Autowired
    private com.hms.Backend.admin.repository.NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    @Autowired
    private com.hms.Backend.admin.repository.DoctorRoomAssignmentRepository doctorRoomAssignmentRepository;

    @Autowired
    private com.hms.Backend.admin.repository.DoctorRepository doctorRepository;

    @Autowired
    private com.hms.Backend.admin.repository.BedRepository bedRepository;

    @GetMapping("/nurses")
    public ResponseEntity<?> getAvailableNursesByDate(
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String shift,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String unitName) {
        try {
            System.out.println("DEBUG: Fetching nurses - Date: [" + date + "], Shift: [" + shift + "], Category: [" + mainCategory + "], Unit: [" + unitName + "]");
            
            // Build a map of nurse IDs to a SET of room numbers for distinct count
            Map<String, java.util.Set<String>> nurseRoomSets = new HashMap<>();
            java.util.Set<String> ineligibleNurseIds = new java.util.HashSet<>();

            if (date != null && !date.isEmpty()) {
                LocalDate dutyDate = LocalDate.parse(date);
                List<com.hms.Backend.admin.model.NurseRoomAssignment> roomAssignments = nurseRoomAssignmentRepository.findAll();
                
                String targetShift = (shift != null) ? shift.trim() : "";
                for (com.hms.Backend.admin.model.NurseRoomAssignment nra : roomAssignments) {
                    boolean dateMatch = false;
                    if (nra.getAssignmentDate() != null) {
                        dateMatch = nra.getAssignmentDate().equals(dutyDate);
                    } else if (nra.getStartDate() != null) {
                        dateMatch = nra.getStartDate().equals(dutyDate);
                    }
                    
                    if (dateMatch && "Active".equalsIgnoreCase(nra.getStatus())) {
                        String nraNurseId = (nra.getNurseId() != null) ? nra.getNurseId().trim() : "NULL";
                        String nraShift = (nra.getShiftLabel() != null) ? nra.getShiftLabel().trim() : "NULL";
                        
                        // If they have ANY assignment today, they are ineligible for other assignments
                        nurseRoomSets.computeIfAbsent(nraNurseId, k -> new java.util.HashSet<>()).add(nra.getRoomNumber() + " (" + nraShift + ")");
                        
                        if (!targetShift.isEmpty() && !nraShift.equalsIgnoreCase(targetShift)) {
                            ineligibleNurseIds.add(nraNurseId);
                        }
                    }
                }
            }

            // Identify nurses WHO ARE scheduled in the Global Duty Schedule for this date and shift
            java.util.Set<String> onDutyNurseIds = new java.util.HashSet<>();
            boolean scheduleExistsForDate = false;

            if (date != null && !date.isEmpty()) {
                LocalDate dutyDate = LocalDate.parse(date);
                List<AdminDutyScheduleWeek> weeks = weekRepository.findAll();
                for (AdminDutyScheduleWeek week : weeks) {
                    if (!"Nurses".equalsIgnoreCase(week.getStaffType())) continue;
                    if (mainCategory != null && !mainCategory.isEmpty() && !mainCategory.equalsIgnoreCase(week.getMainCategory())) continue;
                    
                    if (!dutyDate.isBefore(week.getWeekStartDate()) && !dutyDate.isAfter(week.getWeekEndDate())) {
                        for (AdminDutyScheduleUnit unit : week.getUnits()) {
                            // Filter by Unit Name if provided (e.g., "General Ward")
                            if (unitName != null && !unitName.isEmpty() && !unitName.equalsIgnoreCase(unit.getUnitName())) continue;

                            for (com.hms.Backend.admin.model.AdminDutyScheduleShift s : unit.getShifts()) {
                                String scheduleShiftLabel = s.getShiftLabel() != null ? s.getShiftLabel().trim() : "";
                                
                                // Flexible shift matching
                                boolean shiftMatch = false;
                                if (shift == null || shift.isEmpty()) {
                                    shiftMatch = true;
                                } else if (shift.equalsIgnoreCase(scheduleShiftLabel)) {
                                    shiftMatch = true;
                                } else if ("Duty".equalsIgnoreCase(scheduleShiftLabel) || "General".equalsIgnoreCase(scheduleShiftLabel) || "All Shifts".equalsIgnoreCase(scheduleShiftLabel)) {
                                    shiftMatch = true;
                                } else if (scheduleShiftLabel.toLowerCase().contains(shift.toLowerCase())) {
                                    shiftMatch = true;
                                }

                                if (!shiftMatch) continue;

                                for (AdminDutyShiftAssignment assignment : s.getAssignments()) {
                                    if (assignment.getDutyDate().equals(dutyDate)) {
                                        onDutyNurseIds.add(assignment.getStaffId());
                                        scheduleExistsForDate = true;
                                    }
                                }
                            }
                        }
                    }
                }
            }
            
            // Return nurses who are ON DUTY, with their assignment count
            List<com.hms.Backend.admin.model.Nurse> allNurses = nurseRepository.findAll();
            List<Map<String, Object>> nurseDetails = new ArrayList<>();
            
            for (com.hms.Backend.admin.model.Nurse nurse : allNurses) {
                String cleanId = nurse.getNurseId() != null ? nurse.getNurseId().trim() : "";

                // Rule: If a schedule exists for this date/unit, ONLY show scheduled nurses
                if (scheduleExistsForDate && !onDutyNurseIds.contains(cleanId)) {
                    continue;
                }

                Map<String, Object> map = new HashMap<>();
                map.put("nurseId", nurse.getNurseId());
                map.put("name", nurse.getName());
                map.put("status", nurse.getStatus());
                
                int distinctCount = nurseRoomSets.containsKey(cleanId) ? nurseRoomSets.get(cleanId).size() : 0;
                map.put("assignmentCount", distinctCount);
                
                // Set availability status
                if (ineligibleNurseIds.contains(cleanId)) {
                    map.put("disabled", true);
                    map.put("reason", "Already assigned to another shift today");
                } else if (distinctCount > 0) {
                    map.put("disabled", true);
                    map.put("reason", "Already assigned to room " + nurseRoomSets.get(cleanId).iterator().next() + " today");
                } else {
                    map.put("disabled", false);
                }
                
                map.put("scheduled", false); 
                nurseDetails.add(map);
            }
            
            return ResponseEntity.ok(nurseDetails);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid date or data error: " + e.getMessage()));
        }
    }

    @GetMapping("/doctors")
    public ResponseEntity<?> getAvailableDoctorsByDate(
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String shift,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String unitName) {
        try {
            System.out.println("DEBUG: Fetching doctors - Date: [" + date + "], Shift: [" + shift + "], Category: [" + mainCategory + "], Unit: [" + unitName + "]");
            
            Map<String, java.util.Set<String>> doctorRoomSets = new HashMap<>();
            java.util.Set<String> ineligibleDoctorIds = new java.util.HashSet<>();
            java.util.Set<String> sameShiftDoctorIds = new java.util.HashSet<>();

            if (date != null && !date.isEmpty()) {
                String targetShift = (shift != null) ? shift.trim() : "";
                LocalDate dutyDate = LocalDate.parse(date);
                List<com.hms.Backend.admin.model.DoctorRoomAssignment> roomAssignments = doctorRoomAssignmentRepository.findAll();
                
                // Get all beds to check occupancy
                List<com.hms.Backend.admin.model.Bed> allBeds = bedRepository.findAll();
                java.util.Set<String> occupiedRooms = new java.util.HashSet<>();
                for (com.hms.Backend.admin.model.Bed bed : allBeds) {
                    if ("Occupied".equalsIgnoreCase(bed.getStatus())) {
                        occupiedRooms.add(bed.getBedNumber() + "|" + bed.getWardUnit());
                    }
                }

                for (com.hms.Backend.admin.model.DoctorRoomAssignment dra : roomAssignments) {
                    if (dra.getAssignmentDate() != null && dra.getAssignmentDate().equals(dutyDate) && "Active".equalsIgnoreCase(dra.getStatus())) {
                        String draDoctorId = (dra.getDoctorId() != null) ? dra.getDoctorId().trim() : "NULL";
                        String draShift = (dra.getShiftLabel() != null) ? dra.getShiftLabel().trim() : "NULL";
                        
                        if (!targetShift.isEmpty() && !draShift.equalsIgnoreCase(targetShift)) {
                            ineligibleDoctorIds.add(draDoctorId);
                        }

                        doctorRoomSets.computeIfAbsent(draDoctorId, k -> new java.util.HashSet<>()).add(dra.getRoomNumber());
                    }
                }
            }

            // Identify doctors WHO ARE scheduled in the Global Duty Schedule
            java.util.Set<String> onDutyDoctorIds = new java.util.HashSet<>();
            if (date != null && !date.isEmpty()) {
                LocalDate dutyDate = LocalDate.parse(date);
                List<AdminDutyScheduleWeek> weeks = weekRepository.findAll();
                for (AdminDutyScheduleWeek week : weeks) {
                    if (!"Doctors".equalsIgnoreCase(week.getStaffType())) continue;
                    if (mainCategory != null && !mainCategory.isEmpty() && !mainCategory.equalsIgnoreCase(week.getMainCategory())) continue;
                    
                    if (!dutyDate.isBefore(week.getWeekStartDate()) && !dutyDate.isAfter(week.getWeekEndDate())) {
                        for (AdminDutyScheduleUnit unit : week.getUnits()) {
                            // Filter by Unit Name if provided (e.g., "General Ward")
                            if (unitName != null && !unitName.isEmpty() && !unitName.equalsIgnoreCase(unit.getUnitName())) continue;
                            
                            for (com.hms.Backend.admin.model.AdminDutyScheduleShift s : unit.getShifts()) {
                                String scheduleShiftLabel = s.getShiftLabel() != null ? s.getShiftLabel().trim() : "";
                                boolean shiftMatch = false;
                                if (shift == null || shift.isEmpty()) {
                                    shiftMatch = true;
                                } else if (shift.equalsIgnoreCase(scheduleShiftLabel)) {
                                    shiftMatch = true;
                                } else if ("Duty".equalsIgnoreCase(scheduleShiftLabel) || "General".equalsIgnoreCase(scheduleShiftLabel)) {
                                    shiftMatch = true;
                                } else if (scheduleShiftLabel.toLowerCase().contains(shift.toLowerCase())) {
                                    shiftMatch = true;
                                }
                                
                                if (!shiftMatch) continue;

                                for (AdminDutyShiftAssignment assignment : s.getAssignments()) {
                                    if (assignment.getDutyDate().equals(dutyDate)) {
                                        onDutyDoctorIds.add(assignment.getStaffId());
                                    }
                                }
                            }
                        }
                    }
                }
            }
            
            List<com.hms.Backend.admin.model.Doctor> allDoctors = doctorRepository.findAll();
            List<Map<String, Object>> doctorDetails = new ArrayList<>();
            
            for (com.hms.Backend.admin.model.Doctor doctor : allDoctors) {
                String cleanId = doctor.getDoctorId() != null ? doctor.getDoctorId().trim() : "";
                
                // If a date is provided, they MUST be in onDutyDoctorIds
                if (date != null && !date.isEmpty()) {
                    if (!onDutyDoctorIds.contains(cleanId)) {
                        continue;
                    }
                }

                Map<String, Object> map = new HashMap<>();
                map.put("doctorId", doctor.getDoctorId());
                map.put("name", doctor.getName());
                map.put("status", doctor.getStatus());
                
                int distinctCount = doctorRoomSets.containsKey(cleanId) ? doctorRoomSets.get(cleanId).size() : 0;
                map.put("assignmentCount", distinctCount);
                
                if (ineligibleDoctorIds.contains(cleanId)) {
                    map.put("disabled", true);
                    map.put("reason", "Already assigned to another shift today");
                } else {
                    map.put("disabled", false);
                }
                doctorDetails.add(map);
            }
            return ResponseEntity.ok(doctorDetails);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body(Map.of("message", "Error: " + e.getMessage()));
        }
    }

    @GetMapping("/{staffType}")
    public ResponseEntity<?> getByStaffType(
            @PathVariable String staffType, 
            @RequestParam(required = false) String weekStart,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType) {
        String normalizedStaffType = normalizeStaffType(staffType);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }

        LocalDate startDate = parseWeekStart(weekStart);
        Optional<AdminDutyScheduleWeek> weekOpt = weekRepository.findByStaffTypeIgnoreCaseAndWeekStartDateAndMainCategoryAndOpdType(normalizedStaffType, startDate, mainCategory, opdType);
        
        if (weekOpt.isEmpty() || (isStructureInvalid(weekOpt.get(), normalizedStaffType, mainCategory) && needsDefaultSeeding(normalizedStaffType, mainCategory))) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "No schedule found for this week"));
        }

        return buildScheduleResponse(weekOpt.get(), weekStart);
    }
    @PutMapping("/{staffType}")
    @Transactional
    public ResponseEntity<?> upsertByStaffType(
        @PathVariable String staffType,
        @RequestParam(required = false) String weekStart,
        @RequestParam(required = false) String mainCategory,
        @RequestParam(required = false) String opdType,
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
            .findByStaffTypeIgnoreCaseAndWeekStartDateAndMainCategoryAndOpdType(normalizedStaffType, startDate, mainCategory, opdType)
            .orElseGet(() -> {
                AdminDutyScheduleWeek newWeek = new AdminDutyScheduleWeek();
                newWeek.setStaffType(normalizedStaffType);
                newWeek.setWeekStartDate(startDate);
                newWeek.setWeekEndDate(startDate.plusDays(6));
                newWeek.setMainCategory(mainCategory);
                newWeek.setOpdType(opdType);
                return newWeek;
            });

        updateWeekEntitiesFromJson(week, (ArrayNode) sections);

        AdminDutyScheduleWeek saved = weekRepository.save(week);
        return buildScheduleResponse(saved, weekStart);
    }

    @PostMapping("/seed-defaults/{staffType}")
    @Transactional
    public ResponseEntity<?> seedDefaults(
        @PathVariable String staffType,
        @RequestParam(required = false) String weekStart,
        @RequestParam(required = false) String mainCategory,
        @RequestParam(required = false) String opdType
    ) {
        String normalizedStaffType = normalizeStaffType(staffType);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }

        LocalDate startDate = parseWeekStart(weekStart);

        Optional<AdminDutyScheduleWeek> weekOpt = weekRepository.findByStaffTypeIgnoreCaseAndWeekStartDateAndMainCategoryAndOpdType(normalizedStaffType, startDate, mainCategory, opdType);
        boolean isDocConsultation = "Nurses".equalsIgnoreCase(normalizedStaffType) && "Outpatient (OPD)".equalsIgnoreCase(mainCategory) && "Doctor Consultation".equalsIgnoreCase(opdType);

        if (weekOpt.isPresent() && !weekOpt.get().getUnits().isEmpty() && !isDocConsultation && !isStructureInvalid(weekOpt.get(), normalizedStaffType, mainCategory)) {
            return buildScheduleResponse(weekOpt.get(), weekStart);
        }

        AdminDutyScheduleWeek week = weekOpt.orElseGet(() -> {
            AdminDutyScheduleWeek newWeek = new AdminDutyScheduleWeek();
            newWeek.setStaffType(normalizedStaffType);
            newWeek.setWeekStartDate(startDate);
            newWeek.setWeekEndDate(startDate.plusDays(6));
            newWeek.setMainCategory(mainCategory);
            newWeek.setOpdType(opdType);
            return newWeek;
        });

        // For Doctor Consultation, we pull from Doctor Duty & Fee Settings
        if ("Nurses".equalsIgnoreCase(normalizedStaffType) && "Outpatient (OPD)".equalsIgnoreCase(mainCategory) && "Doctor Consultation".equalsIgnoreCase(opdType)) {
            try {
                List<com.hms.Backend.admin.model.AdminDoctorFeeConfig> doctorConfigs = doctorFeeRepository.findAll();
                if (!doctorConfigs.isEmpty()) {
                    // Map existing units by name to preserve them
                    java.util.Map<String, com.hms.Backend.admin.model.AdminDutyScheduleUnit> existingUnits = week.getUnits().stream()
                        .collect(java.util.stream.Collectors.toMap(com.hms.Backend.admin.model.AdminDutyScheduleUnit::getUnitName, u -> u, (u1, u2) -> u1));
                    
                    java.util.List<com.hms.Backend.admin.model.AdminDutyScheduleUnit> updatedUnits = new java.util.ArrayList<>();
                    int unitOrder = 0;
                    
                    for (com.hms.Backend.admin.model.AdminDoctorFeeConfig docConfig : doctorConfigs) {
                        String unitName = docConfig.getDoctorName() + " (" + docConfig.getSpecialization() + ")";
                        com.hms.Backend.admin.model.AdminDutyScheduleUnit unit = existingUnits.get(unitName);
                        
                        if (unit == null) {
                            unit = new com.hms.Backend.admin.model.AdminDutyScheduleUnit();
                            unit.setScheduleWeek(week);
                            unit.setUnitName(unitName);
                            unit.setShifts(new java.util.ArrayList<>());
                        }
                        
                        unit.setBadge(docConfig.getSpecialization());
                        unit.setDotColor("bg-blue-400");
                        unit.setDisplayOrder(unitOrder++);
                        
                        // Map existing shifts in this unit by time
                        java.util.Map<String, com.hms.Backend.admin.model.AdminDutyScheduleShift> existingShifts = unit.getShifts().stream()
                            .collect(java.util.stream.Collectors.toMap(s -> s.getStartTime() + " - " + s.getEndTime(), s -> s, (s1, s2) -> s1));
                        
                        // Reset activeDays for all existing shifts before updating from config
                        for (com.hms.Backend.admin.model.AdminDutyScheduleShift s : unit.getShifts()) {
                            s.setActiveDays("");
                        }

                        int shiftOrder = 0;
                        if (docConfig.getDutyDays() != null) {
                            for (com.hms.Backend.admin.model.AdminDoctorDutyDay day : docConfig.getDutyDays()) {
                                if (!day.isActive()) continue;
                                int dayIdx = getDayIndex(day.getDayOfWeek());
                                
                                if (day.getSlots() != null) {
                                    for (com.hms.Backend.admin.model.AdminDoctorDutySlot slot : day.getSlots()) {
                                        String startTime = slot.getStartTime() != null ? slot.getStartTime() : "09:00";
                                        String endTime = slot.getEndTime() != null ? slot.getEndTime() : "17:00";
                                        String time = startTime + " - " + endTime;
                                        String shiftLabel = "Shift (" + time + ")";
                                        
                                        com.hms.Backend.admin.model.AdminDutyScheduleShift shift = existingShifts.get(time);
                                        if (shift == null) {
                                            shift = new com.hms.Backend.admin.model.AdminDutyScheduleShift();
                                            shift.setUnit(unit);
                                            shift.setShiftLabel(shiftLabel);
                                            shift.setStartTime(startTime);
                                            shift.setEndTime(endTime);
                                            unit.getShifts().add(shift);
                                            existingShifts.put(time, shift);
                                        }
                                        
                                        // Update activeDays for the day
                                        String current = shift.getActiveDays();
                                        if (current == null || current.isEmpty()) {
                                            shift.setActiveDays(String.valueOf(dayIdx));
                                        } else if (!java.util.Arrays.asList(current.split(",")).contains(String.valueOf(dayIdx))) {
                                            shift.setActiveDays(current + "," + dayIdx);
                                        }
                                        shift.setDisplayOrder(shiftOrder++);
                                    }
                                }
                            }
                        }
                        
                        // Only keep shifts that have at least one active day in this week
                        unit.getShifts().removeIf(s -> s.getActiveDays() == null || s.getActiveDays().isEmpty());
                        updatedUnits.add(unit);
                    }
                    
                    // Replace week units with the updated/merged list
                    week.getUnits().clear();
                    week.getUnits().addAll(updatedUnits);
                    
                    AdminDutyScheduleWeek saved = weekRepository.save(week);
                    return buildScheduleResponse(saved, weekStart);
                } else {
                    // Return a dummy section so user knows sync ran but found no doctors
                    week.getUnits().clear();
                    com.hms.Backend.admin.model.AdminDutyScheduleUnit dummy = new com.hms.Backend.admin.model.AdminDutyScheduleUnit();
                    dummy.setScheduleWeek(week);
                    dummy.setUnitName("No doctors configured in Duty & Fee Settings");
                    dummy.setBadge("No Data");
                    dummy.setDotColor("bg-red-400");
                    dummy.setDisplayOrder(0);
                    week.getUnits().add(dummy);
                    AdminDutyScheduleWeek saved = weekRepository.save(week);
                    return buildScheduleResponse(saved, weekStart);
                }
            } catch (Exception e) {
                e.printStackTrace();
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Sync error: " + e.getMessage(), "stack", Arrays.toString(e.getStackTrace())));
            }
        }

        // Try to find ANY existing week to copy structure from
        List<AdminDutyScheduleWeek> existingWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(normalizedStaffType, mainCategory, opdType);
        if (!existingWeeks.isEmpty()) {
            // Sort by week start date descending to get the most recent structure
            AdminDutyScheduleWeek sourceWeek = existingWeeks.stream()
                .filter(w -> !w.getUnits().isEmpty())
                .sorted((w1, w2) -> w2.getWeekStartDate().compareTo(w1.getWeekStartDate()))
                .findFirst()
                .orElse(null);

            if (sourceWeek != null) {
                copyStructure(sourceWeek, week);
                AdminDutyScheduleWeek saved = weekRepository.save(week);
                return buildScheduleResponse(saved, weekStart);
            }
        }

        // Fallback to hardcoded defaults if no source week found
        JsonNode seededSections = objectMapper.valueToTree(defaultSectionsForStaff(normalizedStaffType, mainCategory, opdType));
        updateWeekEntitiesFromJson(week, (ArrayNode) seededSections);

        AdminDutyScheduleWeek saved = weekRepository.save(week);
        return buildScheduleResponse(saved, weekStart);
    }

    private void copyStructure(AdminDutyScheduleWeek source, AdminDutyScheduleWeek target) {
        // Build a map of existing assignments from the target so we can preserve them
        Map<String, List<AdminDutyShiftAssignment>> existingAssignments = new HashMap<>();
        for (AdminDutyScheduleUnit existingUnit : target.getUnits()) {
            for (AdminDutyScheduleShift existingShift : existingUnit.getShifts()) {
                String key = existingUnit.getUnitName() + "::" + existingShift.getShiftLabel();
                existingAssignments.put(key, new ArrayList<>(existingShift.getAssignments()));
            }
        }

        target.getUnits().clear();
        for (AdminDutyScheduleUnit sourceUnit : source.getUnits()) {
            AdminDutyScheduleUnit targetUnit = new AdminDutyScheduleUnit();
            targetUnit.setScheduleWeek(target);
            targetUnit.setUnitName(sourceUnit.getUnitName());
            targetUnit.setBadge(sourceUnit.getBadge());
            targetUnit.setDotColor(sourceUnit.getDotColor());
            targetUnit.setDisplayOrder(sourceUnit.getDisplayOrder());
            
            for (AdminDutyScheduleShift sourceShift : sourceUnit.getShifts()) {
                AdminDutyScheduleShift targetShift = new AdminDutyScheduleShift();
                targetShift.setUnit(targetUnit);
                targetShift.setShiftLabel(sourceShift.getShiftLabel());
                targetShift.setRoomName(sourceShift.getRoomName());
                targetShift.setStartTime(sourceShift.getStartTime());
                targetShift.setEndTime(sourceShift.getEndTime());
                targetShift.setDisplayOrder(sourceShift.getDisplayOrder());
                targetShift.setActiveDays(sourceShift.getActiveDays());
                
                // Restore any existing assignments for this unit+shift combination
                String key = sourceUnit.getUnitName() + "::" + sourceShift.getShiftLabel();
                List<AdminDutyShiftAssignment> restored = existingAssignments.get(key);
                if (restored != null) {
                    for (AdminDutyShiftAssignment a : restored) {
                        AdminDutyShiftAssignment copy = new AdminDutyShiftAssignment();
                        copy.setShift(targetShift);
                        copy.setDutyDate(a.getDutyDate());
                        copy.setStaffId(a.getStaffId());
                        targetShift.getAssignments().add(copy);
                    }
                }
                targetUnit.getShifts().add(targetShift);
            }
            target.getUnits().add(targetUnit);
        }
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
    public ResponseEntity<?> deleteByStaffType(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType) {
        String normalizedStaffType = normalizeStaffType(staffType);
        if (normalizedStaffType.isEmpty()) {
            return badRequest("staffType is required");
        }
        
        weekRepository.deleteByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(normalizedStaffType, mainCategory, opdType);
        return ResponseEntity.noContent().build();
    }
    @DeleteMapping("/{staffType}/sections")
    public ResponseEntity<?> deleteSectionAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestParam String sectionTitle) {
        String normalizedStaffType = normalizeStaffType(staffType);
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(normalizedStaffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            week.getUnits().removeIf(u -> u.getUnitName().equals(sectionTitle));
            weekRepository.save(week);
        }
        return ResponseEntity.ok(Map.of("message", "Section deleted from all weeks"));
    }

    @PostMapping("/{staffType}/sections")
    public ResponseEntity<?> addSectionAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestBody JsonNode sectionData) {
        String normalizedStaffType = normalizeStaffType(staffType);
        String title = sectionData.get("title").asText();
        
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(normalizedStaffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            AdminDutyScheduleUnit unit = new AdminDutyScheduleUnit();
            unit.setScheduleWeek(week);
            unit.setUnitName(title);
            unit.setBadge(sectionData.has("badge") ? sectionData.get("badge").asText() : "Draft Mode");
            unit.setDotColor(sectionData.has("dotColor") ? sectionData.get("dotColor").asText() : "bg-amber-400");
            week.getUnits().add(unit);
            weekRepository.save(week);
        }
        return ResponseEntity.ok(Map.of("message", "Section added to all weeks"));
    }

    @PutMapping("/{staffType}/sections/rename")
    public ResponseEntity<?> updateSectionTitleAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestParam String oldTitle,
            @RequestParam String newTitle) {
        String normalizedStaffType = normalizeStaffType(staffType);
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(normalizedStaffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            for (AdminDutyScheduleUnit unit : week.getUnits()) {
                if (unit.getUnitName().equals(oldTitle)) {
                    unit.setUnitName(newTitle);
                }
            }
            weekRepository.save(week);
        }
        return ResponseEntity.ok(Map.of("message", "Section renamed across all weeks"));
    }

    @PostMapping("/{staffType}/shifts")
    public ResponseEntity<?> addShiftAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestParam String sectionTitle,
            @RequestBody JsonNode shiftData) {
        String normalizedStaffType = normalizeStaffType(staffType);
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(normalizedStaffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            for (AdminDutyScheduleUnit unit : week.getUnits()) {
                if (unit.getUnitName().equals(sectionTitle)) {
                    AdminDutyScheduleShift shift = new AdminDutyScheduleShift();
                    shift.setUnit(unit);
                    shift.setShiftLabel(shiftData.get("label").asText());
                    shift.setRoomName(shiftData.has("roomName") ? shiftData.get("roomName").asText() : "");
                    String time = shiftData.get("time").asText();
                    String[] times = time.split(" - ");
                    shift.setStartTime(times.length > 0 ? times[0] : "");
                    shift.setEndTime(times.length > 1 ? times[1] : "");
                    unit.getShifts().add(shift);
                }
            }
            weekRepository.save(week);
        }
        return ResponseEntity.ok(Map.of("message", "Shift added to all weeks"));
    }

    @DeleteMapping("/{staffType}/shifts")
    public ResponseEntity<?> deleteShiftAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestParam String sectionTitle,
            @RequestParam String label,
            @RequestParam String time) {
        String normalizedStaffType = normalizeStaffType(staffType);
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(normalizedStaffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            for (AdminDutyScheduleUnit unit : week.getUnits()) {
                if (unit.getUnitName().equals(sectionTitle)) {
                    unit.getShifts().removeIf(s -> s.getShiftLabel().equals(label) && (s.getStartTime() + " - " + s.getEndTime()).equals(time));
                }
            }
            weekRepository.save(week);
        }
        return ResponseEntity.ok(Map.of("message", "Shift deleted from all weeks"));
    }

    @PutMapping("/{staffType}/shifts")
    public ResponseEntity<?> updateShiftAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestParam String sectionTitle,
            @RequestParam String oldLabel,
            @RequestParam String oldTime,
            @RequestBody JsonNode shiftData) {
        String normalizedStaffType = normalizeStaffType(staffType);
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(normalizedStaffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            for (AdminDutyScheduleUnit unit : week.getUnits()) {
                if (unit.getUnitName().equals(sectionTitle)) {
                    for (AdminDutyScheduleShift shift : unit.getShifts()) {
                        String currentLabel = shift.getShiftLabel();
                        String currentTime = shift.getStartTime() + " - " + shift.getEndTime();
                        if (currentLabel.equals(oldLabel) && currentTime.equals(oldTime)) {
                            shift.setShiftLabel(shiftData.get("label").asText());
                            shift.setRoomName(shiftData.has("roomName") ? shiftData.get("roomName").asText() : "");
                            String time = shiftData.get("time").asText();
                            String[] times = time.split(" - ");
                            shift.setStartTime(times.length > 0 ? times[0] : "");
                            shift.setEndTime(times.length > 1 ? times[1] : "");
                        }
                    }
                }
            }
            weekRepository.save(week);
        }
        return ResponseEntity.ok(Map.of("message", "Shift updated across all weeks"));
    }

    @DeleteMapping("/{staffType}/rooms")
    public ResponseEntity<?> deleteRoomAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestParam String sectionTitle,
            @RequestParam String roomName) {
        String normalizedStaffType = normalizeStaffType(staffType);
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(normalizedStaffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            for (AdminDutyScheduleUnit unit : week.getUnits()) {
                if (unit.getUnitName().equals(sectionTitle)) {
                    unit.getShifts().removeIf(s -> s.getRoomName() != null && s.getRoomName().equals(roomName));
                }
            }
            weekRepository.save(week);
        }
        return ResponseEntity.ok(Map.of("message", "Room deleted from all weeks"));
    }

    @PutMapping("/{staffType}/rooms")
    public ResponseEntity<?> editRoomAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestParam String sectionTitle,
            @RequestParam String oldRoomName,
            @RequestParam String newRoomName) {
        String normalizedStaffType = normalizeStaffType(staffType);
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(normalizedStaffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            for (AdminDutyScheduleUnit unit : week.getUnits()) {
                if (unit.getUnitName().equals(sectionTitle)) {
                    for (AdminDutyScheduleShift shift : unit.getShifts()) {
                        if (shift.getRoomName() != null && shift.getRoomName().equals(oldRoomName)) {
                            shift.setRoomName(newRoomName);
                        }
                    }
                }
            }
            weekRepository.save(week);
        }
        return ResponseEntity.ok(Map.of("message", "Room renamed across all weeks"));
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
                    if (dayIndex >= 0 && dayIndex < 7) {
                        staffByDay.get((int) dayIndex).add(assignment.getStaffId());
                    }
                }
                shiftMap.put("staffByDay", staffByDay);
                shiftMap.put("activeDays", shift.getActiveDays() != null ? shift.getActiveDays() : "");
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

    private List<Map<String, Object>> defaultSectionsForStaff(String staffType, String mainCategory, String opdType) {
        if ("Nurses".equalsIgnoreCase(staffType)) {
            if ("Inpatient (IPD)".equalsIgnoreCase(mainCategory)) {
                List<Map<String, Object>> shifts = Arrays.asList(
                    shift("Duty", "", emptyStaffByDay())
                );
                return Arrays.asList(
                    section("General Ward", shifts),
                    section("Intensive Care Unit (ICU)", shifts),
                    section("Pediatric Ward", shifts),
                    section("Maternity Ward", shifts),
                    section("Surgical Ward", shifts),
                    section("Emergency Observation", shifts),
                    section("Cardiac Care Unit (CCU)", shifts),
                    section("Neonatal ICU", shifts)
                );
            }
            return new ArrayList<>();
        }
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
            List<Map<String, Object>> shifts = Arrays.asList(
                shift("General Shift", "09:00 AM - 05:00 PM", emptyStaffByDay())
            );
            return Arrays.asList(
                section("Hematology Lab", shifts),
                section("Biochemistry Lab", shifts),
                section("Microbiology Lab", shifts),
                section("Pathology Lab", shifts),
                section("Immunology Lab", shifts)
            );
        }

        if ("Doctors".equalsIgnoreCase(staffType)) {
            List<Map<String, Object>> shifts = Arrays.asList(
                shift("Duty", "", emptyStaffByDay())
            );
            return Arrays.asList(
                section("General Ward", shifts),
                section("Intensive Care Unit (ICU)", shifts),
                section("Pediatric Ward", shifts),
                section("Maternity Ward", shifts),
                section("Surgical Ward", shifts),
                section("Emergency Observation", shifts),
                section("Cardiac Care Unit (CCU)", shifts),
                section("Neonatal ICU", shifts),
                section("Operation Theater", shifts)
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
        for (int i = 0; i < 7; i++) {
            days.add(new ArrayList<>());
        }
        return days;
    }

    private boolean needsDefaultSeeding(String staffType, String mainCategory) {
        if ("Nurses".equalsIgnoreCase(staffType) && "Inpatient (IPD)".equalsIgnoreCase(mainCategory)) return true;
        if ("Lab Technicians".equalsIgnoreCase(staffType)) return true;
        if ("Doctors".equalsIgnoreCase(staffType)) return true;
        return false;
    }

    private boolean isStructureInvalid(AdminDutyScheduleWeek week, String staffType, String mainCategory) {
        if ("Doctors".equalsIgnoreCase(staffType) && !week.getUnits().isEmpty()) {
            // Force reset if the first unit is "General Medicine" (old default)
            // or if "Operation Theater" is missing from the list
            boolean isOldDefault = "General Medicine".equals(week.getUnits().get(0).getUnitName());
            boolean hasOT = week.getUnits().stream().anyMatch(u -> "Operation Theater".equals(u.getUnitName()));
            return isOldDefault || !hasOT;
        }
        return week.getUnits().isEmpty();
    }

    private boolean isIPDNurse(String staffType, String mainCategory) {
        return "Nurses".equalsIgnoreCase(staffType) && "Inpatient (IPD)".equalsIgnoreCase(mainCategory);
    }

    private int getDayIndex(String dayName) {
        if (dayName == null) return -1;
        switch (dayName.toLowerCase()) {
            case "sunday": return 0;
            case "monday": return 1;
            case "tuesday": return 2;
            case "wednesday": return 3;
            case "thursday": return 4;
            case "friday": return 5;
            case "saturday": return 6;
            default: return -1;
        }
    }

}

