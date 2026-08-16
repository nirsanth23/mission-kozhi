package com.hms.Backend.admin.service;

import com.hms.Backend.admin.model.*;
import com.hms.Backend.admin.repository.*;
import org.springframework.stereotype.Service;

import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class DoctorDutyTrackerService {

    private final DoctorDutyIcuRepository icuRepo;
    private final DoctorDutyOpdRepository opdRepo;
    private final DoctorDutyOtRepository otRepo;
    private final DoctorDutyWardRepository wardRepo;
    private final DoctorDutyConsultationRepository consultationRepo;

    public DoctorDutyTrackerService(
            DoctorDutyIcuRepository icuRepo,
            DoctorDutyOpdRepository opdRepo,
            DoctorDutyOtRepository otRepo,
            DoctorDutyWardRepository wardRepo,
            DoctorDutyConsultationRepository consultationRepo) {
        this.icuRepo = icuRepo;
        this.opdRepo = opdRepo;
        this.otRepo = otRepo;
        this.wardRepo = wardRepo;
        this.consultationRepo = consultationRepo;
    }

    public String getCurrentDuty(String doctorId) {
        LocalDateTime now = LocalDateTime.now();
        LocalTime currentTime = now.toLocalTime();
        
        // Java DayOfWeek: 1 = Monday, 7 = Sunday
        DayOfWeek currentDay = now.getDayOfWeek();
        
        // Match frontend assumption: 0 = Monday, 1 = Tuesday, ..., 6 = Sunday
        int currentDayIndex = currentDay.getValue() - 1;
        
        // String representation for Consultation table (e.g., "Monday")
        String currentDayStr = currentDay.name();

        // 1. Check Ward
        List<DoctorDutyWard> wardDuties = wardRepo.findAll();
        for (DoctorDutyWard w : wardDuties) {
            if (doctorId.equals(w.getDoctorId()) && w.getDay() != null && w.getDay().equalsIgnoreCase(currentDayStr)) {
                if (isTimeBetween(currentTime, w.getStartTime(), w.getEndTime())) {
                    return "Ward: " + (w.getUnitName() != null ? w.getUnitName() : "Assigned");
                }
            }
        }

        // 2. Check ICU
        List<DoctorDutyIcu> icuDuties = icuRepo.findAll();
        for (DoctorDutyIcu i : icuDuties) {
            if (doctorId.equals(i.getDoctorId()) && i.getDay() != null && i.getDay().equalsIgnoreCase(currentDayStr)) {
                if (isTimeBetween(currentTime, i.getStartTime(), i.getEndTime())) {
                    return "ICU: " + (i.getUnitName() != null ? i.getUnitName() : "Assigned");
                }
            }
        }

        // 3. Check OPD
        List<DoctorDutyOpd> opdDuties = opdRepo.findAll();
        for (DoctorDutyOpd o : opdDuties) {
            if (doctorId.equals(o.getDoctorId()) && o.getDay() != null && o.getDay().equalsIgnoreCase(currentDayStr)) {
                if (isTimeBetween(currentTime, o.getStartTime(), o.getEndTime())) {
                    return "OPD: " + (o.getUnitName() != null ? o.getUnitName() : "Assigned");
                }
            }
        }

        // 4. Check OT
        List<DoctorDutyOt> otDuties = otRepo.findAll();
        for (DoctorDutyOt ot : otDuties) {
            if (doctorId.equals(ot.getDoctorId()) && ot.getDay() != null && ot.getDay().equalsIgnoreCase(currentDayStr)) {
                if (isTimeBetween(currentTime, ot.getStartTime(), ot.getEndTime())) {
                    return "OT: " + (ot.getUnitName() != null ? ot.getUnitName() : "Assigned");
                }
            }
        }

        // 5. Check Consultation
        List<DoctorDutyConsultation> consDuties = consultationRepo.findAll();
        for (DoctorDutyConsultation c : consDuties) {
            if (doctorId.equals(c.getDoctorId()) && c.getDayOfWeek() != null) {
                if (c.getDayOfWeek().equalsIgnoreCase(currentDayStr) || c.getDayOfWeek().toUpperCase().startsWith(currentDayStr.substring(0, 3))) {
                    if (isTimeBetween(currentTime, c.getStartTime(), c.getEndTime())) {
                        return "Consultation: " + (c.getAssignedRoom() != null ? c.getAssignedRoom() : "Assigned");
                    }
                }
            }
        }

        return "Unassigned";
    }

    private boolean isTimeBetween(LocalTime currentTime, String startTimeStr, String endTimeStr) {
        if (startTimeStr == null || endTimeStr == null || startTimeStr.isEmpty() || endTimeStr.isEmpty()) return true;
        try {
            // Assume format HH:mm or HH:mm:ss
            LocalTime start = LocalTime.parse(startTimeStr.substring(0, 5), DateTimeFormatter.ofPattern("HH:mm"));
            LocalTime end = LocalTime.parse(endTimeStr.substring(0, 5), DateTimeFormatter.ofPattern("HH:mm"));
            return !currentTime.isBefore(start) && !currentTime.isAfter(end);
        } catch (Exception e) {
            // If parsing fails, fall back to true (assuming they are assigned if day matches)
            return true;
        }
    }
}
