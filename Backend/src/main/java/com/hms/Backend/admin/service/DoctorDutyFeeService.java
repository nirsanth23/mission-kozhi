package com.hms.Backend.admin.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hms.Backend.admin.model.AdminDoctorDutyDay;
import com.hms.Backend.admin.model.AdminDoctorDutySlot;
import com.hms.Backend.admin.model.AdminDoctorFeeConfig;
import com.hms.Backend.admin.model.AdminDoctorSlotOverride;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.AdminDoctorFeeConfigRepository;
import com.hms.Backend.admin.repository.AdminDoctorSlotOverrideRepository;
import com.hms.Backend.admin.repository.ConsultationRoomRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.admin.model.ConsultationRoom;

@Service
public class DoctorDutyFeeService {

    private final AdminDoctorFeeConfigRepository configRepository;
    private final DoctorRepository doctorRepository;
    private final AdminDoctorSlotOverrideRepository overrideRepository;
    private final ConsultationRoomRepository consultationRoomRepository;
    private final ObjectMapper objectMapper;
    private static final Logger log = LoggerFactory.getLogger(DoctorDutyFeeService.class);

    private static final List<String> DAY_ORDER = Arrays.asList(
        "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
    );

    public DoctorDutyFeeService(AdminDoctorFeeConfigRepository configRepository, 
                                DoctorRepository doctorRepository, 
                                AdminDoctorSlotOverrideRepository overrideRepository,
                                ConsultationRoomRepository consultationRoomRepository,
                                ObjectMapper objectMapper) {
        this.configRepository = configRepository;
        this.doctorRepository = doctorRepository;
        this.overrideRepository = overrideRepository;
        this.consultationRoomRepository = consultationRoomRepository;
        this.objectMapper = objectMapper;
    }

    /**
     * Groups all doctors based on their specialization.
     * This helps the frontend display doctors in categories like 'Cardiology', 'Pediatrics', etc.
     */
    public Map<String, List<Map<String, Object>>> getDoctorGroups() {
        log.info("Fetching doctor groups for duty settings...");
        List<Doctor> allDoctors = doctorRepository.findAll();
        Map<String, List<Map<String, Object>>> grouped = new LinkedHashMap<>();
        for (Doctor doc : allDoctors) {
            String specialization = doc.getSpecialization() != null ? doc.getSpecialization() : "General";
            Map<String, Object> doctorInfo = new LinkedHashMap<>();
            doctorInfo.put("id", doc.getId());
            doctorInfo.put("doctorId", doc.getDoctorId());
            doctorInfo.put("name", doc.getName());
            doctorInfo.put("specialization", specialization);
            doctorInfo.put("profilePic", doc.getProfilePic());
            grouped.computeIfAbsent(specialization, ignored -> new ArrayList<>()).add(doctorInfo);
        }
        return grouped;
    }

    /**
     * Gets the configuration (fees and schedule) for a specific doctor.
     * If the doctor doesn't have a configuration yet, it creates a default one.
     */
    public Map<String, Object> getDoctorConfig(String doctorName, String specialization) {
        String normalizedDoctorName = normalizeValue(doctorName);
        String normalizedSpecialization = normalizeValue(specialization);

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
        return resp;
    }

    /**
     * Fetches the configurations for all registered doctors.
     * Useful for seeing a complete list of doctor settings in the admin panel.
     */
    public List<Map<String, Object>> getAllDoctorConfigs() {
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

        return responses;
    }

    /**
     * Updates or creates (Upsert) a doctor's fee and duty schedule settings.
     * This handles both the monetary fees and the weekly working hours.
     */
    @Transactional
    public Map<String, Object> upsertDoctorConfig(String doctorName, String specialization, BigDecimal consultationFee, BigDecimal followUpFee, BigDecimal emergencyFee, JsonNode schedule, String roomNumber) {
        String normalizedDoctorName = normalizeValue(doctorName);
        String normalizedSpecialization = normalizeValue(specialization);

        AdminDoctorFeeConfig config = configRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normalizedDoctorName, normalizedSpecialization)
            .orElseGet(AdminDoctorFeeConfig::new);

        config.setDoctorName(normalizedDoctorName);
        config.setSpecialization(normalizedSpecialization);
        config.setConsultationFee(consultationFee);
        config.setFollowUpFee(followUpFee);
        config.setEmergencyFee(emergencyFee);
        config.setRoomNumber(normalizeValue(roomNumber));
        
        applyScheduleJson(config, schedule);

        AdminDoctorFeeConfig saved = configRepository.save(config);

        // Sync consultation_rooms table with assigned doctor details
        syncConsultationRoomDoctor(saved);

        Map<String, Object> resp = toResponse(saved);
        doctorRepository.findByNameIgnoreCase(saved.getDoctorName())
            .ifPresent(d -> resp.put("doctorEntityId", d.getId()));
        return resp;
    }

    @Transactional
    public void resetDefaults() {
        // Clear doctor assignments from consultation_rooms before deleting fee configs
        List<AdminDoctorFeeConfig> allConfigs = configRepository.findAll();
        for (AdminDoctorFeeConfig cfg : allConfigs) {
            if (cfg.getRoomNumber() != null && !cfg.getRoomNumber().isBlank()) {
                consultationRoomRepository.findByRoomNumber(cfg.getRoomNumber()).ifPresent(room -> {
                    room.setDoctorId(null);
                    room.setDoctorName("Unassigned");
                    consultationRoomRepository.save(room);
                });
            }
        }
        configRepository.deleteAllInBatch();
    }

    /**
     * Syncs the consultation_rooms table with doctor details from the fee config.
     * When a doctor is assigned to a room, the room's doctor_id and doctor_name are updated.
     * When a doctor is unassigned or moved to a different room, the old room is cleared.
     */
    private void syncConsultationRoomDoctor(AdminDoctorFeeConfig config) {
        String doctorName = config.getDoctorName();
        String roomNumber = config.getRoomNumber();

        // Find the doctor's actual ID from the doctors table using exact name match
        String doctorId = null;
        String verifiedDoctorName = null;
        Optional<Doctor> doctorOpt = doctorRepository.findByNameIgnoreCase(doctorName);
        if (doctorOpt.isPresent()) {
            Doctor doctor = doctorOpt.get();
            doctorId = doctor.getDoctorId();
            verifiedDoctorName = doctor.getName();
        }

        // Clear this doctor from any previously assigned rooms
        List<ConsultationRoom> allRooms = consultationRoomRepository.findAll();
        for (ConsultationRoom room : allRooms) {
            if (doctorName != null && doctorName.equalsIgnoreCase(room.getDoctorName())) {
                room.setDoctorId(null);
                room.setDoctorName("Unassigned");
                consultationRoomRepository.save(room);
            }
        }

        // Assign doctor to the new room
        if (roomNumber != null && !roomNumber.isBlank()) {
            Optional<ConsultationRoom> roomOpt = consultationRoomRepository.findByRoomNumber(roomNumber);
            if (roomOpt.isPresent()) {
                ConsultationRoom room = roomOpt.get();
                room.setDoctorId(doctorId);
                room.setDoctorName(verifiedDoctorName != null ? verifiedDoctorName : doctorName);
                consultationRoomRepository.save(room);
            }
        }
    }

    @Transactional
    public boolean deleteDoctorConfig(String doctorName, String specialization) {
        String normalizedDoctorName = normalizeValue(doctorName);
        String normalizedSpecialization = normalizeValue(specialization);

        Optional<AdminDoctorFeeConfig> existing = configRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normalizedDoctorName, normalizedSpecialization);

        if (existing.isPresent()) {
            AdminDoctorFeeConfig config = existing.get();
            // Clear room assignment before deleting
            if (config.getRoomNumber() != null && !config.getRoomNumber().isBlank()) {
                consultationRoomRepository.findByRoomNumber(config.getRoomNumber()).ifPresent(room -> {
                    room.setDoctorId(null);
                    room.setDoctorName("Unassigned");
                    consultationRoomRepository.save(room);
                });
            }
            configRepository.delete(config);
            return true;
        }
        return false;
    }

    /**
     * Toggles a 'Slot Override' to mark a doctor as 'Off Duty' for a specific time on a specific date.
     * For example, if a doctor is taking a sudden leave on a Tuesday morning.
     */
    @Transactional
    public boolean toggleSlotOverride(String doctorName, String specialization, LocalDate overrideDate, String startTime, String endTime, boolean isOff) {
        String nDoctorName = normalizeValue(doctorName);
        String nSpec = normalizeValue(specialization);

        Optional<AdminDoctorSlotOverride> existing = overrideRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndOverrideDateAndStartTimeAndEndTime(
                nDoctorName, nSpec, overrideDate, startTime, endTime
            );

        AdminDoctorSlotOverride override;
        if (existing.isPresent()) {
            override = existing.get();
        } else {
            override = new AdminDoctorSlotOverride();
            override.setDoctorName(nDoctorName);
            override.setSpecialization(nSpec);
            override.setOverrideDate(overrideDate);
            override.setStartTime(startTime);
            override.setEndTime(endTime);
        }
        override.setIsOff(isOff);
        overrideRepository.save(override);
        return isOff;
    }

    public List<Map<String, Object>> getOverrides(String doctorName, String specialization, LocalDate startDate, LocalDate endDate) {
        String nDoctorName = normalizeValue(doctorName);
        String nSpec = normalizeValue(specialization);

        List<AdminDoctorSlotOverride> overrides = overrideRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndOverrideDateBetween(
                nDoctorName, nSpec, startDate, endDate
            );

        return overrides.stream().map(o -> {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("date", o.getOverrideDate().toString());
            map.put("startTime", o.getStartTime());
            map.put("endTime", o.getEndTime());
            map.put("isOff", o.getIsOff());
            return map;
        }).collect(Collectors.toList());
    }

    /**
     * Takes the JSON schedule from the frontend and converts it into database entities.
     * It maps days (Monday, Tuesday...) and their respective time slots.
     */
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
        response.put("roomNumber", config.getRoomNumber());
        response.put("schedule", scheduleList);
        response.put("updatedAt", config.getUpdatedAt());
        return response;
    }

    private String normalizeValue(String value) {
        return value == null ? "" : value.trim();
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
}
