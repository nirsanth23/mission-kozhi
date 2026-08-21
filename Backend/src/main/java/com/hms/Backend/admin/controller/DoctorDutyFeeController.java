package com.hms.Backend.admin.controller;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.hms.Backend.admin.service.DoctorDutyFeeService;

@RestController
@RequestMapping("/api/admin/doctor-duty-fee")
public class DoctorDutyFeeController {

    private final DoctorDutyFeeService doctorDutyFeeService;
    private static final Logger log = LoggerFactory.getLogger(DoctorDutyFeeController.class);

    public DoctorDutyFeeController(DoctorDutyFeeService doctorDutyFeeService) {
        this.doctorDutyFeeService = doctorDutyFeeService;
    }

    /**
     * Endpoint to get lists of doctors grouped by their specialization (e.g., Cardiology, Pediatrics).
     */
    @GetMapping("/doctors")
    public ResponseEntity<?> getDoctorGroups() {
        log.info("Fetching doctor groups for duty settings...");
        Map<String, List<Map<String, Object>>> grouped = doctorDutyFeeService.getDoctorGroups();
        
        List<Map<String, Object>> doctorGroups = new ArrayList<>();
        for (Map.Entry<String, List<Map<String, Object>>> entry : grouped.entrySet()) {
            Map<String, Object> groupObj = new java.util.LinkedHashMap<>();
            groupObj.put("title", entry.getKey());
            groupObj.put("doctors", entry.getValue());
            doctorGroups.add(groupObj);
        }

        return ResponseEntity.ok(Map.of("doctorGroups", doctorGroups));
    }

    /**
     * Endpoint to fetch the fees and duty schedule for a specific doctor.
     */
    @GetMapping("/config")
    public ResponseEntity<?> getDoctorConfig(
        @RequestParam String doctorName,
        @RequestParam String specialization
    ) {
        if (doctorName.trim().isEmpty() || specialization.trim().isEmpty()) {
            return badRequest("doctorName and specialization are required");
        }
        return ResponseEntity.ok(doctorDutyFeeService.getDoctorConfig(doctorName, specialization));
    }

    /**
     * Endpoint to fetch configurations (fees and schedules) for all doctors.
     */
    @GetMapping("/all-configs")
    public ResponseEntity<?> getAllDoctorConfigs() {
        return ResponseEntity.ok(doctorDutyFeeService.getAllDoctorConfigs());
    }

    /**
     * Endpoint to update or create (Upsert) a doctor's fees and their weekly duty schedule.
     */
    @PutMapping("/config")
    public ResponseEntity<?> upsertDoctorConfig(
        @RequestParam String doctorName,
        @RequestParam String specialization,
        @RequestBody DoctorDutyFeeUpsertRequest request
    ) {
        if (doctorName.trim().isEmpty() || specialization.trim().isEmpty()) {
            return badRequest("doctorName and specialization are required");
        }

        if (request == null || request.getSchedule() == null || !request.getSchedule().isArray()) {
            return badRequest("Request body must include schedule as an array");
        }

        BigDecimal consultationFee = toNonNegativeMoney(request.getConsultationFee());
        if (consultationFee == null) return badRequest("consultationFee must be zero or positive");

        BigDecimal followUpFee = toNonNegativeMoney(request.getFollowUpFee());
        if (followUpFee == null) return badRequest("followUpFee must be zero or positive");

        BigDecimal emergencyFee = toNonNegativeMoney(request.getEmergencyFee());
        if (emergencyFee == null) return badRequest("emergencyFee must be zero or positive");

        return ResponseEntity.ok(doctorDutyFeeService.upsertDoctorConfig(
            doctorName, specialization, consultationFee, followUpFee, emergencyFee, request.getSchedule(), request.getRoomNumber()
        ));
    }

    @PostMapping("/seed-defaults")
    public ResponseEntity<?> seedDefaults() {
        return ResponseEntity.ok(Map.of("message", "Seeding is now disabled to use real database doctors"));
    }

    @PostMapping("/reset-defaults")
    public ResponseEntity<?> resetDefaults() {
        doctorDutyFeeService.resetDefaults();
        return ResponseEntity.ok(Map.of("message", "Doctor configs reset"));
    }

    @DeleteMapping("/config")
    public ResponseEntity<?> deleteDoctorConfig(
        @RequestParam String doctorName,
        @RequestParam String specialization
    ) {
        boolean deleted = doctorDutyFeeService.deleteDoctorConfig(doctorName, specialization);
        if (!deleted) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.noContent().build();
    }

    /**
     * Endpoint to mark a doctor as 'Off Duty' for a specific date and time.
     * Useful for managing sudden leaves or schedule changes.
     */
    @PostMapping("/override")
    public ResponseEntity<?> toggleSlotOverride(
        @RequestParam String doctorName,
        @RequestParam String specialization,
        @RequestParam String date, 
        @RequestParam String startTime,
        @RequestParam String endTime,
        @RequestParam boolean isOff
    ) {
        if (doctorName.trim().isEmpty() || specialization.trim().isEmpty()) {
            return badRequest("doctorName and specialization are required");
        }
        LocalDate overrideDate = LocalDate.parse(date);
        boolean status = doctorDutyFeeService.toggleSlotOverride(doctorName, specialization, overrideDate, startTime, endTime, isOff);
        return ResponseEntity.ok(Map.of("message", "Override updated", "status", status));
    }

    @GetMapping("/overrides")
    public ResponseEntity<?> getOverrides(
        @RequestParam String doctorName,
        @RequestParam String specialization,
        @RequestParam String startDate, 
        @RequestParam String endDate
    ) {
        if (doctorName.trim().isEmpty() || specialization.trim().isEmpty()) {
            return badRequest("doctorName and specialization are required");
        }
        LocalDate sDate = LocalDate.parse(startDate);
        LocalDate eDate = LocalDate.parse(endDate);
        return ResponseEntity.ok(doctorDutyFeeService.getOverrides(doctorName, specialization, sDate, eDate));
    }

    @PostMapping("/notify-consultation")
    public ResponseEntity<?> notifyConsultation(
        @RequestParam String doctorName,
        @RequestParam String specialization,
        @RequestParam(required = false) String weekStart
    ) {
        if (doctorName.trim().isEmpty() || specialization.trim().isEmpty()) {
            return badRequest("doctorName and specialization are required");
        }
        doctorDutyFeeService.notifyDoctorConsultation(doctorName, specialization, weekStart);
        return ResponseEntity.ok(Map.of("message", "Consultation duty notification sent successfully"));
    }

    @PostMapping("/notify-unit")
    public ResponseEntity<?> notifyUnit(
        @RequestParam String category,
        @RequestParam String unitName,
        @RequestParam(required = false) String weekStart
    ) {
        if (category.trim().isEmpty() || unitName.trim().isEmpty()) {
            return badRequest("category and unitName are required");
        }
        doctorDutyFeeService.notifyDoctorUnitWeek(category, unitName, weekStart);
        return ResponseEntity.ok(Map.of("message", "Duty notification sent successfully"));
    }

    private BigDecimal toNonNegativeMoney(BigDecimal value) {
        if (value == null || value.compareTo(BigDecimal.ZERO) < 0) {
            return null;
        }
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private ResponseEntity<Map<String, Object>> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    public static class DoctorDutyFeeUpsertRequest {
        private BigDecimal consultationFee;
        private BigDecimal followUpFee;
        private BigDecimal emergencyFee;
        private String roomNumber;
        private JsonNode schedule;

        public BigDecimal getConsultationFee() { return consultationFee; }
        public void setConsultationFee(BigDecimal consultationFee) { this.consultationFee = consultationFee; }
        public BigDecimal getFollowUpFee() { return followUpFee; }
        public void setFollowUpFee(BigDecimal followUpFee) { this.followUpFee = followUpFee; }
        public BigDecimal getEmergencyFee() { return emergencyFee; }
        public void setEmergencyFee(BigDecimal emergencyFee) { this.emergencyFee = emergencyFee; }
        public String getRoomNumber() { return roomNumber; }
        public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }
        public JsonNode getSchedule() { return schedule; }
        public void setSchedule(JsonNode schedule) { this.schedule = schedule; }
    }
}

