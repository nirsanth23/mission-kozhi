package com.hms.Backend.admin.controller;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.hms.Backend.admin.model.AdminDutyScheduleUnit;
import com.hms.Backend.admin.model.AdminDutyScheduleWeek;
import com.hms.Backend.admin.model.AdminDutyShiftAssignment;
import com.hms.Backend.admin.repository.AdminDutyScheduleWeekRepository;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.admin.repository.DoctorRoomAssignmentRepository;
import com.hms.Backend.admin.repository.LabTechnicianRepository;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.admin.repository.NurseRoomAssignmentRepository;
import com.hms.Backend.admin.service.AdminDutyScheduleService;
import com.hms.Backend.util.AppConstants;

/**
 * This controller handles API requests for the Duty Schedule of all staff 
 * (Nurses, Lab Technicians, and Doctors).
 */
@RestController
@RequestMapping("/api/admin/duty-schedule")
public class DutyScheduleController {

    @Autowired
    private AdminDutyScheduleService dutyScheduleService;
    
    @Autowired
    private NurseRepository nurseRepository;
    
    @Autowired
    private LabTechnicianRepository labTechnicianRepository;
    
    @Autowired
    private DoctorRepository doctorRepository;
    
    @Autowired
    private AdminDutyScheduleWeekRepository weekRepository;
    
    @Autowired
    private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    @Autowired
    private DoctorRoomAssignmentRepository doctorRoomAssignmentRepository;

    @Autowired
    private BedRepository bedRepository;
    
    private static final Logger log = LoggerFactory.getLogger(DutyScheduleController.class);

    /**
     * Fetches lists of all staff IDs (Nurses, Lab Techs, Doctors) 
     * to show them as options in the dropdowns.
     */
    @GetMapping("/staff")
    public ResponseEntity<?> getStaffGroups() {
        log.info("Fetching staff groups for duty settings...");
        Map<String, List<String>> grouped = new LinkedHashMap<>();
        
        grouped.put("Nurses", nurseRepository.findAll().stream().map(n -> n.getNurseId()).filter(id -> id != null).sorted().collect(Collectors.toList()));
        grouped.put("Lab Technicians", labTechnicianRepository.findAll().stream().map(lt -> lt.getLabTechId()).filter(id -> id != null).sorted().collect(Collectors.toList()));
        grouped.put("Doctors", doctorRepository.findAll().stream().map(d -> d.getDoctorId()).filter(id -> id != null).sorted().collect(Collectors.toList()));

        List<Map<String, Object>> staffGroups = new ArrayList<>();
        for (Map.Entry<String, List<String>> entry : grouped.entrySet()) {
            Map<String, Object> groupObj = new LinkedHashMap<>();
            groupObj.put("title", entry.getKey());
            groupObj.put("staff", entry.getValue());
            staffGroups.add(groupObj);
        }
        return ResponseEntity.ok(Map.of("staffGroups", staffGroups));
    }

    @GetMapping("/nurses")
    public ResponseEntity<?> getAvailableNursesByDate(
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String shift,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String unitName) {
        try {
            // Build a map of nurse IDs to a SET of room numbers for distinct count
            Map<String, Set<String>> nurseRoomSets = new HashMap<>();
            Set<String> ineligibleNurseIds = new HashSet<>();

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
                    
                    if (dateMatch && AppConstants.STATUS_ACTIVE.equalsIgnoreCase(nra.getStatus())) {
                        String nraNurseId = (nra.getNurseId() != null) ? nra.getNurseId().trim() : "NULL";
                        String nraShift = (nra.getShiftLabel() != null) ? nra.getShiftLabel().trim() : "NULL";
                        
                        // If they have ANY assignment today, they are ineligible for other assignments
                        nurseRoomSets.computeIfAbsent(nraNurseId, k -> new HashSet<>()).add(nra.getRoomNumber() + " (" + nraShift + ")");
                        
                        if (!targetShift.isEmpty() && !nraShift.equalsIgnoreCase(targetShift)) {
                            ineligibleNurseIds.add(nraNurseId);
                        }
                    }
                }
            }

            // Identify nurses WHO ARE scheduled in the Global Duty Schedule for this date and shift
            Set<String> onDutyNurseIds = new HashSet<>();
            boolean scheduleExistsForDate = false;

            if (date != null && !date.isEmpty()) {
                LocalDate dutyDate = LocalDate.parse(date);
                List<AdminDutyScheduleWeek> weeks = weekRepository.findAll();
                for (AdminDutyScheduleWeek week : weeks) {
                    if (!AppConstants.STAFF_TYPE_NURSE.equalsIgnoreCase(week.getStaffType())) continue;
                    if (mainCategory != null && !mainCategory.isEmpty() && !mainCategory.equalsIgnoreCase(week.getMainCategory())) continue;
                    
                    if (!dutyDate.isBefore(week.getWeekStartDate()) && !dutyDate.isAfter(week.getWeekEndDate())) {
                        for (AdminDutyScheduleUnit unit : week.getUnits()) {
                            // Filter by Unit Name if provided (e.g., "General Ward")
                            if (unitName != null && !unitName.isEmpty() && !unitName.equalsIgnoreCase(unit.getUnitName())) continue;

                            for (com.hms.Backend.admin.model.AdminDutyScheduleShift s : unit.getShifts()) {
                                String scheduleShiftLabel = s.getShiftLabel() != null ? s.getShiftLabel().trim() : "";
                                
                                // WHY: Flexible shift matching is implemented to handle variations in shift labeling 
                                // (e.g., 'Duty' vs 'General') while ensuring staff availability across overlapping time slots.
                                boolean shiftMatch = false;
                                if (shift == null || shift.isEmpty()) {
                                    shiftMatch = true;
                                } else if (shift.equalsIgnoreCase(scheduleShiftLabel)) {
                                    shiftMatch = true;
                                } else if (AppConstants.SHIFT_DUTY.equalsIgnoreCase(scheduleShiftLabel) || "General".equalsIgnoreCase(scheduleShiftLabel) || "All Shifts".equalsIgnoreCase(scheduleShiftLabel)) {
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
            log.error("Error in getAvailableNursesByDate", e);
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
            Map<String, Set<String>> doctorRoomSets = new HashMap<>();
            Set<String> ineligibleDoctorIds = new HashSet<>();

            if (date != null && !date.isEmpty()) {
                String targetShift = (shift != null) ? shift.trim() : "";
                LocalDate dutyDate = LocalDate.parse(date);
                List<com.hms.Backend.admin.model.DoctorRoomAssignment> roomAssignments = doctorRoomAssignmentRepository.findAll();
                
                for (com.hms.Backend.admin.model.DoctorRoomAssignment dra : roomAssignments) {
                    if (dra.getAssignmentDate() != null && dra.getAssignmentDate().equals(dutyDate) && AppConstants.STATUS_ACTIVE.equalsIgnoreCase(dra.getStatus())) {
                        String draDoctorId = (dra.getDoctorId() != null) ? dra.getDoctorId().trim() : "NULL";
                        String draShift = (dra.getShiftLabel() != null) ? dra.getShiftLabel().trim() : "NULL";
                        
                        if (!targetShift.isEmpty() && !draShift.equalsIgnoreCase(targetShift)) {
                            ineligibleDoctorIds.add(draDoctorId);
                        }

                        doctorRoomSets.computeIfAbsent(draDoctorId, k -> new HashSet<>()).add(dra.getRoomNumber());
                    }
                }
            }

            // Identify doctors WHO ARE scheduled in the Global Duty Schedule
            Set<String> onDutyDoctorIds = new HashSet<>();
            if (date != null && !date.isEmpty()) {
                LocalDate dutyDate = LocalDate.parse(date);
                List<AdminDutyScheduleWeek> weeks = weekRepository.findAll();
                for (AdminDutyScheduleWeek week : weeks) {
                    if (!AppConstants.STAFF_TYPE_DOCTOR.equalsIgnoreCase(week.getStaffType())) continue;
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
                                } else if (AppConstants.SHIFT_DUTY.equalsIgnoreCase(scheduleShiftLabel) || "General".equalsIgnoreCase(scheduleShiftLabel)) {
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
            log.error("Error in getAvailableDoctorsByDate", e);
            return ResponseEntity.badRequest().body(Map.of("message", "Error: " + e.getMessage()));
        }
    }

    @GetMapping("/{staffType}")
    public ResponseEntity<?> getByStaffType(
            @PathVariable String staffType, 
            @RequestParam(required = false) String weekStart,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType) {
        
        return dutyScheduleService.getWeek(staffType, weekStart, mainCategory, opdType)
                .map(week -> ResponseEntity.ok(dutyScheduleService.mapWeekToSectionsResponse(week, weekStart)))
                .orElse(ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "No schedule found for this week")));
    }

    @PutMapping("/{staffType}")
    @Transactional
    public ResponseEntity<?> upsertByStaffType(
            @PathVariable String staffType,
            @RequestParam(required = false) String weekStart,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestBody JsonNode sections) {
        
        if (sections == null || !sections.isArray()) {
            return badRequest("Request body must be a JSON array of sections");
        }

        AdminDutyScheduleWeek saved = dutyScheduleService.upsertWeek(staffType, weekStart, mainCategory, opdType, (ArrayNode) sections);
        return ResponseEntity.ok(dutyScheduleService.mapWeekToSectionsResponse(saved, weekStart));
    }

    /**
     * This starts a new week by copying the schedule from the previous week 
     * or setting up empty slots.
     */
    @PostMapping("/seed-defaults/{staffType}")
    public ResponseEntity<?> seedDefaults(
            @PathVariable String staffType,
            @RequestParam(required = false) String weekStart,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType) {
        
        AdminDutyScheduleWeek seeded = dutyScheduleService.seedDefaults(staffType, weekStart, mainCategory, opdType);
        return ResponseEntity.ok(dutyScheduleService.mapWeekToSectionsResponse(seeded, weekStart));
    }

    @GetMapping
    public ResponseEntity<?> getAll() {
        return ResponseEntity.ok(dutyScheduleService.getAllWeeks().stream()
                .map(week -> dutyScheduleService.mapWeekToSectionsResponse(week, week.getWeekStartDate().toString()))
                .collect(Collectors.toList()));
    }

    @DeleteMapping("/{staffType}")
    public ResponseEntity<?> deleteByStaffType(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType) {
        dutyScheduleService.deleteByStaffType(staffType, mainCategory, opdType);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{staffType}/sections")
    public ResponseEntity<?> deleteSectionAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestParam String sectionTitle) {
        dutyScheduleService.deleteSectionAcrossWeeks(staffType, mainCategory, opdType, sectionTitle);
        return ResponseEntity.ok(Map.of("message", "Section deleted from all weeks"));
    }

    /**
     * Dynamic management: Add/Delete sections or shifts across ALL weeks 
     * to keep the layout consistent.
     */
    @PostMapping("/{staffType}/sections")
    public ResponseEntity<?> addSectionAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestBody JsonNode sectionData) {
        String title = sectionData.path("title").asText("");
        String badge = sectionData.has("badge") ? sectionData.get("badge").asText() : null;
        String dotColor = sectionData.has("dotColor") ? sectionData.get("dotColor").asText() : null;
        
        dutyScheduleService.addSectionAcrossWeeks(staffType, mainCategory, opdType, title, badge, dotColor);
        return ResponseEntity.ok(Map.of("message", "Section added to all weeks"));
    }

    @PutMapping("/{staffType}/sections/rename")
    public ResponseEntity<?> updateSectionTitleAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestParam String oldTitle,
            @RequestParam String newTitle) {
        dutyScheduleService.renameSectionAcrossWeeks(staffType, mainCategory, opdType, oldTitle, newTitle);
        return ResponseEntity.ok(Map.of("message", "Section renamed across all weeks"));
    }

    @PostMapping("/{staffType}/shifts")
    public ResponseEntity<?> addShiftAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestParam String sectionTitle,
            @RequestBody JsonNode shiftData) {
        
        String label = shiftData.path("label").asText("");
        String roomName = shiftData.path("roomName").asText("");
        String time = shiftData.path("time").asText("");
        String[] times = time.split(" - ");
        String startTime = times.length > 0 ? times[0] : "";
        String endTime = times.length > 1 ? times[1] : "";

        dutyScheduleService.addShiftAcrossWeeks(staffType, mainCategory, opdType, sectionTitle, label, roomName, startTime, endTime);
        return ResponseEntity.ok(Map.of("message", "Shift added to all weeks"));
    }

    @DeleteMapping("/{staffType}/shifts")
    public ResponseEntity<?> deleteShiftAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestParam String sectionTitle,
            @RequestParam String label,
            @RequestParam(required = false) String time) {
        dutyScheduleService.deleteShiftAcrossWeeks(staffType, mainCategory, opdType, sectionTitle, label, time);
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
        
        String newLabel = shiftData.path("label").asText("");
        String newRoomName = shiftData.path("roomName").asText("");
        String newTime = shiftData.path("time").asText("");
        String[] times = newTime.split(" - ");
        String newStartTime = times.length > 0 ? times[0] : "";
        String newEndTime = times.length > 1 ? times[1] : "";

        dutyScheduleService.updateShiftAcrossWeeks(staffType, mainCategory, opdType, sectionTitle, oldLabel, oldTime, newLabel, newRoomName, newStartTime, newEndTime);
        return ResponseEntity.ok(Map.of("message", "Shift updated across all weeks"));
    }

    @DeleteMapping("/{staffType}/rooms")
    public ResponseEntity<?> deleteRoomAcrossWeeks(
            @PathVariable String staffType,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType,
            @RequestParam String sectionTitle,
            @RequestParam String roomName) {
        dutyScheduleService.deleteRoomAcrossWeeks(staffType, mainCategory, opdType, sectionTitle, roomName);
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
        dutyScheduleService.renameRoomAcrossWeeks(staffType, mainCategory, opdType, sectionTitle, oldRoomName, newRoomName);
        return ResponseEntity.ok(Map.of("message", "Room renamed across all weeks"));
    }

    private ResponseEntity<Map<String, Object>> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    @GetMapping("/labs")
    public ResponseEntity<List<String>> getAvailableLabs() {
        return ResponseEntity.ok(dutyScheduleService.getAvailableLabs());
    }

    @GetMapping("/validate-overlap")
    public ResponseEntity<Map<String, Object>> validateOverlap(
            @RequestParam(required = false) String staffId,
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String time) {
        return ResponseEntity.ok(dutyScheduleService.validateOverlap(staffId, date, time));
    }

    @PostMapping("/notify-unit-week")
    public ResponseEntity<Map<String, Object>> notifyUnitWeek(
            @RequestParam String staffType,
            @RequestParam String weekStart,
            @RequestParam String unitName,
            @RequestParam(required = false) String mainCategory,
            @RequestParam(required = false) String opdType) {
        dutyScheduleService.notifyUnitWeek(staffType, weekStart, unitName, mainCategory, opdType);
        return ResponseEntity.ok(Map.of("message", "Notifications sent successfully"));
    }
}
