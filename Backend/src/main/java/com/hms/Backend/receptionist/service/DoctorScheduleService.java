package com.hms.Backend.receptionist.service;

import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.model.DoctorConsultationFee;
import com.hms.Backend.admin.model.DoctorDutyConsultation;
import com.hms.Backend.admin.repository.DoctorConsultationFeeRepository;
import com.hms.Backend.admin.repository.DoctorDutyConsultationRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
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
    private DoctorConsultationFeeRepository feeRepository;

    @Autowired
    private DoctorDutyConsultationRepository dutyRepository;

    @Autowired
    private PatientAppointmentRepository appointmentRepository;

    @Autowired
    private DoctorScheduleRepository scheduleRepository;

    private static final Pattern TIME_PATTERN = Pattern.compile("^(\\d{1,2}):(\\d{2})\\s*(AM|PM)?$", Pattern.CASE_INSENSITIVE);

    @Transactional
    public Map<String, Object> getDoctorSchedules(LocalDate date, String department, String query) {
        List<Doctor> doctors = doctorRepository.findAll();

        if (department != null && !department.trim().isEmpty() && !department.equalsIgnoreCase("All Departments")) {
            doctors = doctors.stream()
                    .filter(d -> d.getSpecialization() != null && d.getSpecialization().equalsIgnoreCase(department.trim()))
                    .collect(Collectors.toList());
        }

        if (query != null && !query.trim().isEmpty()) {
            String q = query.toLowerCase().trim();
            doctors = doctors.stream()
                    .filter(d -> d.getName().toLowerCase().contains(q) || d.getDoctorId().toLowerCase().contains(q) || (d.getSpecialization() != null && d.getSpecialization().toLowerCase().contains(q)))
                    .collect(Collectors.toList());
        }

        List<DoctorScheduleDto> dtos = new ArrayList<>();
        String dayOfWeekStr = date.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH);

        int availableCount = 0;
        int fullyBookedCount = 0;
        int onLeaveCount = 0;
        int unavailableCount = 0;
        int totalOpenSlots = 0;

        int openSlotsMorning = 0;
        int openSlotsAfternoon = 0;
        int openSlotsEvening = 0;

        for (Doctor doc : doctors) {
            Optional<DoctorDutyConsultation> dutyOpt = dutyRepository
                    .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndDayOfWeekIgnoreCase(doc.getName(), doc.getSpecialization(), dayOfWeekStr);

            List<PatientAppointment> appointments = appointmentRepository
                    .findByDoctorNameAndAppointmentDate(doc.getName(), date.toString());
            int appointmentsCount = appointments.size();

            String status = "Unavailable";
            int availableSlots = 0;
            int unavailableSlots = 0;
            String nextAvailableTime = "N/A";
            String availableSlotsRange = "";
            String unavailableSlotsRange = "";
            String roomNumber = "101";

            if (dutyOpt.isPresent()) {
                DoctorDutyConsultation duty = dutyOpt.get();
                if (duty.getAssignedRoom() != null && !duty.getAssignedRoom().isBlank()) {
                    roomNumber = duty.getAssignedRoom();
                }

                if (Boolean.TRUE.equals(duty.getIsOff())) {
                    status = "On Leave";
                    onLeaveCount++;
                } else {
                    status = "Available";
                    int maxSlots = duty.getMaxSlots() != null ? duty.getMaxSlots() : 20;
                    int openSlots = Math.max(0, maxSlots - appointmentsCount);

                    if (openSlots <= 0) {
                        status = "Fully Booked";
                        fullyBookedCount++;
                    } else {
                        availableCount++;
                        availableSlots = openSlots;
                        totalOpenSlots += availableSlots;

                        String start = duty.getStartTime() != null ? duty.getStartTime() : "10:00 AM";
                        String end = duty.getEndTime() != null ? duty.getEndTime() : "03:00 PM";
                        availableSlotsRange = start + " TO " + end;
                        nextAvailableTime = start;

                        int startHour = parseHour(start);
                        if (startHour < 12) openSlotsMorning += availableSlots;
                        else if (startHour < 17) openSlotsAfternoon += availableSlots;
                        else openSlotsEvening += availableSlots;
                    }
                }
            } else {
                status = "Unavailable";
                unavailableCount++;
            }

            DoctorScheduleDto dto = new DoctorScheduleDto();
            dto.setDoctorId(doc.getDoctorId());
            dto.setName(doc.getName());
            dto.setSpecialization(doc.getSpecialization());
            dto.setProfilePic(doc.getProfilePic());
            dto.setStatus(status);
            dto.setRoomNumber(roomNumber);
            dto.setWardUnit(doc.getSpecialization());
            dto.setTodaysAppointments(appointmentsCount);
            dto.setAvailableSlots(availableSlots);
            dto.setUnavailableSlots(unavailableSlots);
            dto.setNextAvailableDate(date.toString());
            dto.setNextAvailableTime(nextAvailableTime);
            dto.setAvailableSlotsRange(availableSlotsRange);
            dto.setUnavailableSlotsRange(unavailableSlotsRange);

            dtos.add(dto);
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalDoctors", doctors.size());
        summary.put("availableCount", availableCount);
        summary.put("fullyBookedCount", fullyBookedCount);
        summary.put("onLeaveCount", onLeaveCount);
        summary.put("unavailableCount", unavailableCount);
        summary.put("totalOpenSlots", totalOpenSlots);
        summary.put("openSlotsMorning", openSlotsMorning);
        summary.put("openSlotsAfternoon", openSlotsAfternoon);
        summary.put("openSlotsEvening", openSlotsEvening);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("schedules", dtos);
        response.put("summary", summary);

        return response;
    }

    private int parseHour(String timeStr) {
        if (timeStr == null) return 10;
        try {
            Matcher m = TIME_PATTERN.matcher(timeStr.trim());
            if (m.matches()) {
                int hrs = Integer.parseInt(m.group(1));
                String ampm = m.group(3);
                if (ampm != null && ampm.equalsIgnoreCase("PM") && hrs < 12) hrs += 12;
                if (ampm != null && ampm.equalsIgnoreCase("AM") && hrs == 12) hrs = 0;
                return hrs;
            }
        } catch (Exception e) {}
        return 10;
    }

    private String normalizeTime(String time) {
        if (time == null) return "";
        time = time.trim().replace(".", ":");
        Matcher m = TIME_PATTERN.matcher(time);
        if (!m.matches()) return time;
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

    public void saveNotes(String doctorId, LocalDate date, String notes) {
        // Optional notes save
    }
}
