package com.hms.Backend.admin.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;
import com.hms.Backend.admin.model.ConsultationRoom;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.model.DoctorConsultationFee;
import com.hms.Backend.admin.model.DoctorDutyConsultation;
import com.hms.Backend.admin.repository.ConsultationRoomRepository;
import com.hms.Backend.admin.repository.DoctorConsultationFeeRepository;
import com.hms.Backend.admin.repository.DoctorDutyConsultationRepository;
import com.hms.Backend.admin.repository.DoctorRepository;

@Service
public class DoctorDutyFeeService {

    private final DoctorConsultationFeeRepository feeRepository;
    private final DoctorDutyConsultationRepository dutyRepository;
    private final DoctorRepository doctorRepository;
    private final ConsultationRoomRepository consultationRoomRepository;
    private static final Logger log = LoggerFactory.getLogger(DoctorDutyFeeService.class);

    private static final List<String> DAY_ORDER = Arrays.asList(
        "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
    );

    public DoctorDutyFeeService(DoctorConsultationFeeRepository feeRepository,
                                DoctorDutyConsultationRepository dutyRepository,
                                DoctorRepository doctorRepository,
                                ConsultationRoomRepository consultationRoomRepository) {
        this.feeRepository = feeRepository;
        this.dutyRepository = dutyRepository;
        this.doctorRepository = doctorRepository;
        this.consultationRoomRepository = consultationRoomRepository;
    }

    public Map<String, List<Map<String, Object>>> getDoctorGroups() {
        log.info("Fetching doctor groups for duty settings...");
        List<Doctor> allDoctors = doctorRepository.findAll();
        Map<String, List<Map<String, Object>>> grouped = new LinkedHashMap<>();
        for (Doctor doc : allDoctors) {
            String specialization = doc.getSpecialization() != null ? doc.getSpecialization() : "General";
            String normSpec = specialization.toLowerCase().trim();
            if (normSpec.contains("general medicine") || normSpec.contains("general surgeon")) {
                continue;
            }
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

    public Map<String, Object> getDoctorConfig(String doctorName, String specialization) {
        String normName = normalizeValue(doctorName);
        String normSpec = normalizeValue(specialization);

        Optional<DoctorConsultationFee> feeOpt = feeRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normName, normSpec);

        DoctorConsultationFee feeConfig = feeOpt.orElseGet(() -> {
            DoctorConsultationFee created = new DoctorConsultationFee();
            created.setDoctorName(normName);
            created.setSpecialization(normSpec);
            doctorRepository.findByNameIgnoreCase(normName).ifPresent(d -> created.setDoctorId(d.getDoctorId()));
            created.setConsultationFee(new BigDecimal("1500.00"));
            created.setFollowupFee(new BigDecimal("1600.00"));
            created.setEmergencyFee(new BigDecimal("5000.00"));
            return feeRepository.save(created);
        });

        List<DoctorDutyConsultation> duties = dutyRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normName, normSpec);

        if (duties.isEmpty()) {
            duties = new ArrayList<>();
        }

        Map<String, Object> response = buildConfigResponse(feeConfig, duties);
        doctorRepository.findByNameIgnoreCase(normName).ifPresent(d -> response.put("doctorEntityId", d.getId()));
        return response;
    }

    public List<Map<String, Object>> getAllDoctorConfigs() {
        log.info("Fetching all doctor duty configurations...");
        List<Doctor> allDoctors = doctorRepository.findAll();
        List<Map<String, Object>> responses = new ArrayList<>();

        for (Doctor doc : allDoctors) {
            String name = doc.getName();
            String spec = doc.getSpecialization() != null ? doc.getSpecialization() : "General";
            String normSpec = spec.toLowerCase().trim();
            if (normSpec.contains("general medicine") || normSpec.contains("general surgeon")) {
                continue;
            }
            responses.add(getDoctorConfig(name, spec));
        }

        return responses;
    }

    @Transactional
    public Map<String, Object> upsertDoctorConfig(String doctorName, String specialization,
                                                 BigDecimal consultationFee, BigDecimal followUpFee,
                                                 BigDecimal emergencyFee, JsonNode schedule, String roomNumber) {
        String normName = normalizeValue(doctorName);
        String normSpec = normalizeValue(specialization);

        Optional<DoctorConsultationFee> feeOpt = feeRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normName, normSpec);

        DoctorConsultationFee feeConfig = feeOpt.orElseGet(DoctorConsultationFee::new);
        feeConfig.setDoctorName(normName);
        feeConfig.setSpecialization(normSpec);
        doctorRepository.findByNameIgnoreCase(normName).ifPresent(d -> feeConfig.setDoctorId(d.getDoctorId()));
        feeConfig.setConsultationFee(consultationFee != null ? consultationFee : new BigDecimal("1500.00"));
        feeConfig.setFollowupFee(followUpFee != null ? followUpFee : new BigDecimal("1600.00"));
        feeConfig.setEmergencyFee(emergencyFee != null ? emergencyFee : new BigDecimal("5000.00"));

        DoctorConsultationFee savedFee = feeRepository.save(feeConfig);

        // Update duties table
        List<DoctorDutyConsultation> updatedDuties = new ArrayList<>();
        if (schedule != null && schedule.isArray()) {
            for (JsonNode dayNode : schedule) {
                String dayName = dayNode.path("day").asText("");
                if (dayName.isBlank()) continue;

                DoctorDutyConsultation duty = dutyRepository
                    .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndDayOfWeekIgnoreCase(normName, normSpec, dayName)
                    .orElseGet(DoctorDutyConsultation::new);

                duty.setDoctorId(savedFee.getDoctorId());
                duty.setDoctorName(normName);
                duty.setSpecialization(normSpec);
                duty.setDayOfWeek(dayName);
                duty.setAssignedRoom(roomNumber);

                boolean isOff = true;
                if (dayNode.has("offDuty")) {
                    isOff = dayNode.path("offDuty").asBoolean(true);
                } else if (dayNode.has("isOff")) {
                    isOff = dayNode.path("isOff").asBoolean(true);
                }

                // If slots array is present and empty, it means OFF DUTY
                if (dayNode.has("slots") && dayNode.path("slots").isArray() && dayNode.path("slots").isEmpty()) {
                    isOff = true;
                }

                duty.setIsOff(isOff);

                if (isOff) {
                    duty.setStartTime(null);
                    duty.setEndTime(null);
                    duty.setMaxSlots(0);
                } else {
                    String timeRange = "";
                    if (dayNode.has("slots") && dayNode.path("slots").isArray() && !dayNode.path("slots").isEmpty()) {
                        JsonNode slot0 = dayNode.path("slots").get(0);
                        String from = slot0.path("from").asText("");
                        String to = slot0.path("to").asText("");
                        if (!from.isBlank() && !to.isBlank()) {
                            timeRange = from + " TO " + to;
                        }
                        if (slot0.has("maxSlots")) {
                            duty.setMaxSlots(slot0.path("maxSlots").asInt(20));
                        }
                    } else if (dayNode.has("timeRange") && !dayNode.path("timeRange").asText().isBlank()) {
                        timeRange = dayNode.path("timeRange").asText();
                    }

                    if (duty.getMaxSlots() == null || duty.getMaxSlots() == 0) {
                        duty.setMaxSlots(dayNode.path("slotsCount").asInt(20));
                    }

                    if (timeRange.contains(" TO ")) {
                        String[] parts = timeRange.split(" TO ");
                        duty.setStartTime(parts[0].trim());
                        duty.setEndTime(parts[1].trim());
                    } else {
                        duty.setStartTime(null);
                        duty.setEndTime(null);
                        duty.setIsOff(true);
                    }
                }

                updatedDuties.add(dutyRepository.save(duty));
            }
        }

        syncConsultationRoomDoctor(normName, roomNumber, savedFee.getDoctorId());

        Map<String, Object> resp = buildConfigResponse(savedFee, updatedDuties);
        doctorRepository.findByNameIgnoreCase(normName).ifPresent(d -> resp.put("doctorEntityId", d.getId()));
        return resp;
    }

    @Transactional
    public void resetDefaults() {
        feeRepository.deleteAllInBatch();
        dutyRepository.deleteAllInBatch();
    }

    @Transactional
    public boolean deleteDoctorConfig(String doctorName, String specialization) {
        String normName = normalizeValue(doctorName);
        String normSpec = normalizeValue(specialization);

        Optional<DoctorConsultationFee> feeOpt = feeRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normName, normSpec);

        if (feeOpt.isPresent()) {
            feeRepository.delete(feeOpt.get());
            dutyRepository.deleteByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(normName, normSpec);
            return true;
        }
        return false;
    }

    public List<Object> getOverrides(String doctorName, String specialization, java.time.LocalDate startDate, java.time.LocalDate endDate) {
        return java.util.Collections.emptyList();
    }

    public boolean toggleSlotOverride(String doctorName, String specialization, java.time.LocalDate date, String startTime, String endTime, boolean isOff) {
        Optional<DoctorDutyConsultation> dutyOpt = dutyRepository
            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndDayOfWeekIgnoreCase(doctorName, specialization, date.getDayOfWeek().getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.ENGLISH));
        dutyOpt.ifPresent(duty -> {
            duty.setIsOff(isOff);
            dutyRepository.save(duty);
        });
        return true;
    }

    private List<DoctorDutyConsultation> createDefaultDuties(String doctorName, String specialization, String doctorId) {
        List<DoctorDutyConsultation> defaultList = new ArrayList<>();
        for (String day : DAY_ORDER) {
            DoctorDutyConsultation duty = new DoctorDutyConsultation();
            duty.setDoctorId(doctorId);
            duty.setDoctorName(doctorName);
            duty.setSpecialization(specialization);
            duty.setDayOfWeek(day);
            duty.setAssignedRoom(null);
            duty.setStartTime("10:00 AM");
            duty.setEndTime("03:00 PM");
            duty.setMaxSlots(20);

            if ("Wednesday".equalsIgnoreCase(day) || "Saturday".equalsIgnoreCase(day) || "Sunday".equalsIgnoreCase(day)) {
                duty.setIsOff(true);
            } else {
                duty.setIsOff(false);
            }
            defaultList.add(dutyRepository.save(duty));
        }
        return defaultList;
    }

    private Map<String, Object> buildConfigResponse(DoctorConsultationFee fee, List<DoctorDutyConsultation> duties) {
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("id", fee.getId());
        resp.put("doctorName", fee.getDoctorName());
        resp.put("specialization", fee.getSpecialization());
        resp.put("consultationFee", fee.getConsultationFee());
        resp.put("followUpFee", fee.getFollowupFee());
        resp.put("emergencyFee", fee.getEmergencyFee());

        String room = null;
        if (duties != null && !duties.isEmpty() && duties.get(0).getAssignedRoom() != null) {
            room = duties.get(0).getAssignedRoom();
        }
        resp.put("roomNumber", room != null ? room : "");

        List<Map<String, Object>> scheduleList = new ArrayList<>();
        for (String day : DAY_ORDER) {
            DoctorDutyConsultation match = null;
            if (duties != null) {
                for (DoctorDutyConsultation d : duties) {
                    if (day.equalsIgnoreCase(d.getDayOfWeek())) {
                        match = d;
                        break;
                    }
                }
            }

            Map<String, Object> dayMap = new LinkedHashMap<>();
            dayMap.put("day", day);

            boolean isOff = (match == null) || Boolean.TRUE.equals(match.getIsOff());
            dayMap.put("isOff", isOff);
            dayMap.put("offDuty", isOff);
            dayMap.put("active", !isOff);

            String startTime = (!isOff && match != null && match.getStartTime() != null) ? match.getStartTime() : "";
            String endTime = (!isOff && match != null && match.getEndTime() != null) ? match.getEndTime() : "";
            int maxSlots = (!isOff && match != null && match.getMaxSlots() != null) ? match.getMaxSlots() : 0;

            dayMap.put("slotsCount", maxSlots);

            if (!isOff && !startTime.isBlank() && !endTime.isBlank()) {
                dayMap.put("timeRange", startTime + " TO " + endTime);
                dayMap.put("slots", List.of(Map.of("from", startTime, "to", endTime, "maxSlots", maxSlots > 0 ? maxSlots : 20, "active", true)));
            } else {
                dayMap.put("timeRange", "");
                dayMap.put("slots", List.of());
            }

            scheduleList.add(dayMap);
        }

        resp.put("schedule", scheduleList);
        return resp;
    }

    private void syncConsultationRoomDoctor(String doctorName, String roomNumber, String doctorId) {
        // First unassign doctor from any previous room
        List<ConsultationRoom> existingRooms = consultationRoomRepository.findAll();
        for (ConsultationRoom r : existingRooms) {
            if (doctorName != null && doctorName.equalsIgnoreCase(r.getDoctorName())) {
                r.setDoctorId(null);
                r.setDoctorName("Unassigned");
                consultationRoomRepository.save(r);
            }
        }

        if (roomNumber != null && !roomNumber.isBlank() && !"-".equals(roomNumber.trim())) {
            consultationRoomRepository.findByRoomNumber(roomNumber).ifPresent(room -> {
                room.setDoctorId(doctorId);
                room.setDoctorName(doctorName);
                consultationRoomRepository.save(room);
            });
        }
    }

    private String normalizeValue(String input) {
        if (input == null) return "";
        return input.trim();
    }
}
