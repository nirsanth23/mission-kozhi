package com.hms.Backend.receptionist.service;

import com.hms.Backend.admin.model.*;
import com.hms.Backend.admin.repository.*;
import com.hms.Backend.receptionist.dto.DoctorScheduleDto;
import com.hms.Backend.receptionist.model.DoctorSchedule;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.DoctorScheduleRepository;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.TextStyle;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class DoctorScheduleService {

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private DoctorRoomAssignmentRepository roomAssignmentRepository;

    @Autowired
    private AdminDoctorFeeConfigRepository configRepository;

    @Autowired
    private AdminDoctorSlotOverrideRepository overrideRepository;

    @Autowired
    private PatientAppointmentRepository appointmentRepository;

    @Autowired
    private DoctorScheduleRepository scheduleRepository;

    private static final Pattern TIME_PATTERN = Pattern.compile("^(\\d{1,2}):(\\d{2})\\s*(AM|PM)?$", Pattern.CASE_INSENSITIVE);

    @Transactional
    public Map<String, Object> getDoctorSchedules(LocalDate date, String department, String query) {
        List<Doctor> doctors = doctorRepository.findAll();

        // Filter by department (specialization) if specified
        if (department != null && !department.trim().isEmpty() && !department.equalsIgnoreCase("All Departments")) {
            doctors = doctors.stream()
                    .filter(d -> d.getSpecialization() != null && d.getSpecialization().equalsIgnoreCase(department.trim()))
                    .collect(Collectors.toList());
        }

        // Filter by query (name or doctorId) if specified
        if (query != null && !query.trim().isEmpty()) {
            String q = query.toLowerCase().trim();
            doctors = doctors.stream()
                    .filter(d -> d.getName().toLowerCase().contains(q) || d.getDoctorId().toLowerCase().contains(q) || (d.getSpecialization() != null && d.getSpecialization().toLowerCase().contains(q)))
                    .collect(Collectors.toList());
        }

        List<DoctorScheduleDto> dtos = new ArrayList<>();
        String dayOfWeekStr = date.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH); // e.g. "Monday"

        int availableCount = 0;
        int fullyBookedCount = 0;
        int onLeaveCount = 0;
        int unavailableCount = 0;
        int totalOpenSlots = 0;

        int openSlotsMorning = 0;
        int openSlotsAfternoon = 0;
        int openSlotsEvening = 0;

        LocalTime rightNow = LocalTime.now();
        String currentFormattedTime = String.format("%02d:%02d", rightNow.getHour(), rightNow.getMinute());
        boolean isToday = date.equals(LocalDate.now());

        for (Doctor doc : doctors) {
            // 1. Room Assignment
            List<DoctorRoomAssignment> assignments = roomAssignmentRepository.findByDoctorIdOnDate(doc.getDoctorId(), date);
            String roomNumber = "N/A";
            String wardUnit = "N/A";
            if (!assignments.isEmpty()) {
                DoctorRoomAssignment assignment = assignments.get(0);
                roomNumber = assignment.getRoomNumber() != null ? assignment.getRoomNumber() : "N/A";
                wardUnit = assignment.getWardUnit() != null ? assignment.getWardUnit() : "N/A";
            }

            // 2. Load Configuration Schedule
            Optional<AdminDoctorFeeConfig> configOpt = configRepository
                    .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(doc.getName(), doc.getSpecialization());

            // 3. Appointments
            List<PatientAppointment> appointments = appointmentRepository
                    .findByDoctorNameAndAppointmentDate(doc.getName(), date.toString());
            int appointmentsCount = appointments.size();

            // 4. Overrides
            List<AdminDoctorSlotOverride> overrides = overrideRepository
                    .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndOverrideDate(doc.getName(), doc.getSpecialization(), date);

            List<Map<String, Object>> dutySlotsList = new ArrayList<>();
            String status = "Unavailable";
            int availableSlots = 0;
            int unavailableSlots = 0;
            String nextAvailableTime = "N/A";
            String availableSlotsRange = "";
            String unavailableSlotsRange = "";

            List<String> activeTimeRanges = new ArrayList<>();
            List<String> offTimeRanges = new ArrayList<>();
            List<String> futureAvailableSlots = new ArrayList<>();

            // If doctor status is explicitly set to Unavailable/On Leave
            if ("Unavailable".equalsIgnoreCase(doc.getStatus())) {
                status = "Unavailable";
                unavailableCount++;
            } else if ("On Leave".equalsIgnoreCase(doc.getStatus())) {
                status = "On Leave";
                onLeaveCount++;
            } else if (configOpt.isPresent()) {
                AdminDoctorFeeConfig config = configOpt.get();
                Optional<AdminDoctorDutyDay> dutyDayOpt = config.getDutyDays().stream()
                        .filter(d -> d.getDayOfWeek().equalsIgnoreCase(dayOfWeekStr))
                        .findFirst();

                if (dutyDayOpt.isPresent()) {
                    AdminDoctorDutyDay dutyDay = dutyDayOpt.get();
                    if (dutyDay.isOffDuty() || !dutyDay.isActive()) {
                        status = "On Leave";
                        onLeaveCount++;
                    } else {
                        // Calculate slots
                        for (AdminDoctorDutySlot slot : dutyDay.getSlots()) {
                            if (!slot.getActive()) {
                                continue;
                            }

                            // Check overrides
                            boolean isOverriddenOff = overrides.stream()
                                    .anyMatch(o -> o.getStartTime().equals(slot.getStartTime()) && o.getEndTime().equals(slot.getEndTime()) && o.getIsOff());

                            String slotTimeStr = slot.getStartTime() + " - " + slot.getEndTime();

                            Map<String, Object> slotDetail = new LinkedHashMap<>();
                            slotDetail.put("timeRange", slotTimeStr);
                            slotDetail.put("maxSlots", slot.getMaxSlots());

                            if (isOverriddenOff) {
                                unavailableSlots++;
                                offTimeRanges.add(slotTimeStr);
                                slotDetail.put("availableSlots", 0);
                                slotDetail.put("status", "Unavailable");
                            } else {
                                // Count booked appointments for this slot
                                String normalizedSlotStart = normalizeTime(slot.getStartTime());
                                long bookedInSlot = appointments.stream()
                                        .filter(app -> normalizeTime(app.getAppointmentTime()).equals(normalizedSlotStart) && !"Cancelled".equalsIgnoreCase(app.getStatus()))
                                        .count();

                                int remaining = Math.max(0, slot.getMaxSlots() - (int) bookedInSlot);
                                slotDetail.put("availableSlots", remaining);
                                if (remaining > 0) {
                                    slotDetail.put("status", "Available");
                                    availableSlots += remaining;
                                    activeTimeRanges.add(slotTimeStr);

                                    // Category open slots by time of day
                                    if (isMorning(normalizedSlotStart)) {
                                        openSlotsMorning += remaining;
                                    } else if (isAfternoon(normalizedSlotStart)) {
                                        openSlotsAfternoon += remaining;
                                    } else if (isEvening(normalizedSlotStart)) {
                                        openSlotsEvening += remaining;
                                    }

                                    // Next available slots check
                                    if (!isToday || normalizedSlotStart.compareTo(currentFormattedTime) > 0) {
                                        futureAvailableSlots.add(slot.getStartTime());
                                    }
                                } else {
                                    slotDetail.put("status", "Fully Booked");
                                    offTimeRanges.add(slotTimeStr + " (Full)");
                                }
                            }
                            dutySlotsList.add(slotDetail);
                        }

                        // Determine final status
                        if (dutyDay.getSlots().isEmpty()) {
                            status = "Unavailable";
                            unavailableCount++;
                        } else if (dutySlotsList.isEmpty()) {
                            status = "On Leave";
                            onLeaveCount++;
                        } else if (availableSlots > 0) {
                            status = "Available";
                            availableCount++;
                        } else {
                            boolean allUnavailable = true;
                            for(Map<String, Object> sd : dutySlotsList) {
                                if(!"Unavailable".equals(sd.get("status"))) {
                                    allUnavailable = false;
                                    break;
                                }
                            }
                            if (allUnavailable) {
                                status = "On Leave";
                                onLeaveCount++;
                            } else {
                                status = "Fully Booked";
                                fullyBookedCount++;
                            }
                        }
                    }
                } else {
                    status = "Unavailable";
                    unavailableCount++;
                }
            } else {
                status = "Unavailable";
                unavailableCount++;
            }

            // Create slot ranges
            if (!activeTimeRanges.isEmpty()) {
                availableSlotsRange = activeTimeRanges.get(0).split(" - ")[0] + " - " + activeTimeRanges.get(activeTimeRanges.size() - 1).split(" - ")[1];
            } else {
                availableSlotsRange = "No active slots";
            }

            if (!offTimeRanges.isEmpty()) {
                unavailableSlotsRange = offTimeRanges.get(0).split(" - ")[0] + " - " + offTimeRanges.get(offTimeRanges.size() - 1).split(" - ")[1].replace(" (Full)", "");
            } else {
                unavailableSlotsRange = "None";
            }

            // Set next available time and date
            String nextAvailableDateVal = "Today";
            if (!futureAvailableSlots.isEmpty()) {
                nextAvailableTime = futureAvailableSlots.get(0);
                nextAvailableDateVal = "Today";
            } else if (availableSlots > 0 && !isToday) {
                // If future date, just return first active slot start time
                nextAvailableTime = activeTimeRanges.get(0).split(" - ")[0];
                nextAvailableDateVal = date.format(java.time.format.DateTimeFormatter.ofPattern("MMM dd"));
            } else {
                // Find next duty day starting from tomorrow
                boolean foundNext = false;
                if (configOpt.isPresent()) {
                    AdminDoctorFeeConfig config = configOpt.get();
                    for (int i = 1; i <= 14; i++) {
                        LocalDate futureDate = date.plusDays(i);
                        String futureDayOfWeek = futureDate.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH);

                        Optional<AdminDoctorDutyDay> dutyDayOpt = config.getDutyDays().stream()
                                .filter(d -> d.getDayOfWeek().equalsIgnoreCase(futureDayOfWeek))
                                .findFirst();

                        if (dutyDayOpt.isPresent()) {
                            AdminDoctorDutyDay dutyDay = dutyDayOpt.get();
                            if (dutyDay.isActive() && !dutyDay.isOffDuty() && !dutyDay.getSlots().isEmpty()) {
                                List<AdminDoctorSlotOverride> futureOverrides = overrideRepository
                                        .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndOverrideDate(doc.getName(), doc.getSpecialization(), futureDate);

                                for (AdminDoctorDutySlot slot : dutyDay.getSlots()) {
                                    if (slot.getActive() == null || slot.getActive()) {
                                        boolean isSlotOverriddenOff = futureOverrides.stream()
                                                .anyMatch(o -> o.getStartTime().equals(slot.getStartTime()) && o.getEndTime().equals(slot.getEndTime()) && o.getIsOff());
                                        if (!isSlotOverriddenOff) {
                                            nextAvailableTime = (i == 1) ? "Tomorrow" : futureDate.format(java.time.format.DateTimeFormatter.ofPattern("MMM dd"));
                                            nextAvailableDateVal = slot.getStartTime();
                                            foundNext = true;
                                            break;
                                        }
                                    }
                                }
                            }
                        }
                        if (foundNext) {
                            break;
                        }
                    }
                }
                if (!foundNext) {
                    nextAvailableTime = "N/A";
                    nextAvailableDateVal = "N/A";
                }
            }

            totalOpenSlots += availableSlots;

            // 5. Update/Save Database Entity for persistence & tracking
            Optional<DoctorSchedule> availabilityOpt = scheduleRepository.findByDoctorIdAndAvailabilityDate(doc.getDoctorId(), date);
            DoctorSchedule dbRecord = availabilityOpt.orElseGet(DoctorSchedule::new);
            dbRecord.setDoctorId(doc.getDoctorId());
            dbRecord.setAvailabilityDate(date);
            dbRecord.setStatus(status);
            dbRecord.setRoomNumber(roomNumber);
            dbRecord.setAvailableSlots(availableSlots);
            dbRecord.setUnavailableSlots(unavailableSlots);
            dbRecord.setNextAvailableTime(nextAvailableTime);
            dbRecord.setNextAvailableDate(nextAvailableDateVal);
            dbRecord.setTodaysAppointments(appointmentsCount);
            scheduleRepository.save(dbRecord);

            // 6. Build DTO
            DoctorScheduleDto dto = DoctorScheduleDto.builder()
                    .id(dbRecord.getId())
                    .doctorId(doc.getDoctorId())
                    .name(doc.getName())
                    .specialization(doc.getSpecialization() != null ? doc.getSpecialization() : "General")
                    .qualifications(doc.getQualifications() != null ? doc.getQualifications() : "")
                    .profilePic(doc.getProfilePic())
                    .date(date)
                    .roomNumber(roomNumber)
                    .wardUnit(wardUnit)
                    .availableSlots(availableSlots)
                    .availableSlotsRange(availableSlotsRange)
                    .unavailableSlots(unavailableSlots)
                    .unavailableSlotsRange(unavailableSlotsRange)
                    .nextAvailableTime(nextAvailableTime)
                    .nextAvailableDate(dbRecord.getNextAvailableDate())
                    .todaysAppointments(appointmentsCount)
                    .status(status)
                    .notes(dbRecord.getNotes())
                    .email(doc.getEmail())
                    .phone(doc.getPhone())
                    .phoneCode(doc.getPhoneCode())
                    .nic(doc.getNic())
                    .dob(doc.getDob())
                    .licenseNumber(doc.getLicenseNumber())
                    .bio(doc.getBio())
                    .dutySlots(dutySlotsList)
                    .build();

            dtos.add(dto);
        }

        // Summary calculations
        int totalDocs = doctors.size();
        double availablePct = totalDocs > 0 ? (availableCount * 100.0 / totalDocs) : 0.0;
        double fullyBookedPct = totalDocs > 0 ? (fullyBookedCount * 100.0 / totalDocs) : 0.0;
        double onLeavePct = totalDocs > 0 ? (onLeaveCount * 100.0 / totalDocs) : 0.0;
        double unavailablePct = totalDocs > 0 ? (unavailableCount * 100.0 / totalDocs) : 0.0;

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("availableDoctors", availableCount);
        stats.put("availableDoctorsPct", Math.round(availablePct * 10.0) / 10.0);
        stats.put("fullyBooked", fullyBookedCount);
        stats.put("fullyBookedPct", Math.round(fullyBookedPct * 10.0) / 10.0);
        stats.put("onLeave", onLeaveCount);
        stats.put("onLeavePct", Math.round(onLeavePct * 10.0) / 10.0);
        stats.put("unavailable", unavailableCount);
        stats.put("unavailablePct", Math.round(unavailablePct * 10.0) / 10.0);
        stats.put("openSlots", totalOpenSlots);
        stats.put("openSlotsMorning", openSlotsMorning);
        stats.put("openSlotsAfternoon", openSlotsAfternoon);
        stats.put("openSlotsEvening", openSlotsEvening);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("doctors", dtos);
        response.put("stats", stats);

        return response;
    }

    @Transactional
    public void saveNotes(String doctorId, LocalDate date, String notes) {
        Optional<DoctorSchedule> availabilityOpt = scheduleRepository.findByDoctorIdAndAvailabilityDate(doctorId, date);
        DoctorSchedule dbRecord = availabilityOpt.orElseGet(() -> {
            DoctorSchedule record = new DoctorSchedule();
            record.setDoctorId(doctorId);
            record.setAvailabilityDate(date);
            return record;
        });
        dbRecord.setNotes(notes);
        scheduleRepository.save(dbRecord);
    }

    private String normalizeTime(String time) {
        if (time == null) return "";
        time = time.trim().replace(".", ":");
        Matcher m = TIME_PATTERN.matcher(time);
        if (!m.matches()) {
            return time;
        }
        int hours = Integer.parseInt(m.group(1));
        int minutes = Integer.parseInt(m.group(2));
        String ampm = m.group(3);
        if (ampm != null) {
            ampm = ampm.toUpperCase();
            if (ampm.equals("PM") && hours < 12) hours += 12;
            if (ampm.equals("AM") && hours == 12) hours = 0;
        }
        return String.format("%02d:%02d", hours, minutes);
    }

    private boolean isMorning(String normalizedTime) {
        return normalizedTime.compareTo("06:00") >= 0 && normalizedTime.compareTo("12:00") < 0;
    }

    private boolean isAfternoon(String normalizedTime) {
        return normalizedTime.compareTo("12:00") >= 0 && normalizedTime.compareTo("18:00") < 0;
    }

    private boolean isEvening(String normalizedTime) {
        return normalizedTime.compareTo("18:00") >= 0 && normalizedTime.compareTo("22:00") < 0;
    }
}
