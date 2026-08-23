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
        // 1. Check Ward
        List<DoctorDutyWard> wardDuties = wardRepo.findAll();
        for (DoctorDutyWard w : wardDuties) {
            if (doctorId.equals(w.getDoctorId())) {
                if (isCurrentlyInShift(w.getDutyDate(), w.getDay(), w.getStartTime(), w.getEndTime())) {
                    return "Ward: " + (w.getUnitName() != null ? w.getUnitName() : "Assigned");
                }
            }
        }

        // 2. Check ICU
        List<DoctorDutyIcu> icuDuties = icuRepo.findAll();
        for (DoctorDutyIcu i : icuDuties) {
            if (doctorId.equals(i.getDoctorId())) {
                if (isCurrentlyInShift(i.getDutyDate(), i.getDay(), i.getStartTime(), i.getEndTime())) {
                    return "ICU: " + (i.getUnitName() != null ? i.getUnitName() : "Assigned");
                }
            }
        }

        // 3. Check OPD
        List<DoctorDutyOpd> opdDuties = opdRepo.findAll();
        for (DoctorDutyOpd o : opdDuties) {
            if (doctorId.equals(o.getDoctorId())) {
                if (isCurrentlyInShift(o.getDutyDate(), o.getDay(), o.getStartTime(), o.getEndTime())) {
                    return "OPD: " + (o.getUnitName() != null ? o.getUnitName() : "Assigned");
                }
            }
        }

        // 4. Check OT
        List<DoctorDutyOt> otDuties = otRepo.findAll();
        for (DoctorDutyOt ot : otDuties) {
            if (doctorId.equals(ot.getDoctorId())) {
                if (isCurrentlyInShift(ot.getDutyDate(), ot.getDay(), ot.getStartTime(), ot.getEndTime())) {
                    return "OT: " + (ot.getUnitName() != null ? ot.getUnitName() : "Assigned");
                }
            }
        }

        // 5. Check Consultation
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        String currentDayStr = now.getDayOfWeek().name();
        List<DoctorDutyConsultation> consDuties = consultationRepo.findAll();
        for (DoctorDutyConsultation c : consDuties) {
            if (doctorId.equals(c.getDoctorId()) && c.getDayOfWeek() != null) {
                if (c.getDayOfWeek().equalsIgnoreCase(currentDayStr) || c.getDayOfWeek().toUpperCase().startsWith(currentDayStr.substring(0, 3))) {
                    if (!Boolean.TRUE.equals(c.getIsOff())) {
                        return "Consultation: " + (c.getAssignedRoom() != null && !c.getAssignedRoom().isEmpty() ? c.getAssignedRoom() : "Assigned");
                    }
                }
            }
        }

        return "Unassigned";
    }

    /**
     * Structured duty info returned by getCurrentDutyInfo().
     */
    public static class DutyInfo {
        public String dutyType;  // "Ward", "ICU", "OPD", "OT", "Consultation", "Unassigned"
        public String unitName;  // e.g. "Neuro-1", "ICU-1", "OPD Room 3", "OT-1", "Room 131"

        public DutyInfo(String dutyType, String unitName) {
            this.dutyType = dutyType;
            this.unitName = unitName;
        }
    }

    /**
     * Returns structured current duty info (type + unit) for the given doctor.
     * Uses the same matching logic as getCurrentDuty() but returns a DutyInfo object.
     */
    public DutyInfo getCurrentDutyInfo(String doctorId) {
        LocalDateTime now = LocalDateTime.now();
        LocalTime currentTime = now.toLocalTime();
        String currentDayStr = now.getDayOfWeek().name();
        String currentDateStr = now.format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));

        // 1. Check Ward
        List<DoctorDutyWard> wardDuties = wardRepo.findAll();
        for (DoctorDutyWard w : wardDuties) {
            if (doctorId.equals(w.getDoctorId())) {
                if (isCurrentlyInShift(w.getDutyDate(), w.getDay(), w.getStartTime(), w.getEndTime())) {
                    return new DutyInfo("Ward", w.getUnitName() != null ? w.getUnitName() : "Assigned");
                }
            }
        }

        // 2. Check ICU
        List<DoctorDutyIcu> icuDuties = icuRepo.findAll();
        for (DoctorDutyIcu i : icuDuties) {
            if (doctorId.equals(i.getDoctorId())) {
                if (isCurrentlyInShift(i.getDutyDate(), i.getDay(), i.getStartTime(), i.getEndTime())) {
                    return new DutyInfo("ICU", i.getUnitName() != null ? i.getUnitName() : "Assigned");
                }
            }
        }

        // 3. Check OPD
        List<DoctorDutyOpd> opdDuties = opdRepo.findAll();
        for (DoctorDutyOpd o : opdDuties) {
            if (doctorId.equals(o.getDoctorId())) {
                if (isCurrentlyInShift(o.getDutyDate(), o.getDay(), o.getStartTime(), o.getEndTime())) {
                    return new DutyInfo("OPD", o.getUnitName() != null ? o.getUnitName() : "Assigned");
                }
            }
        }

        // 4. Check OT
        List<DoctorDutyOt> otDuties = otRepo.findAll();
        for (DoctorDutyOt ot : otDuties) {
            if (doctorId.equals(ot.getDoctorId())) {
                if (isCurrentlyInShift(ot.getDutyDate(), ot.getDay(), ot.getStartTime(), ot.getEndTime())) {
                    return new DutyInfo("OT", ot.getUnitName() != null ? ot.getUnitName() : "Assigned");
                }
            }
        }

        // 5. Check Consultation
        List<DoctorDutyConsultation> consDuties = consultationRepo.findAll();
        for (DoctorDutyConsultation c : consDuties) {
            if (doctorId.equals(c.getDoctorId()) && c.getDayOfWeek() != null) {
                if (c.getDayOfWeek().equalsIgnoreCase(currentDayStr) || c.getDayOfWeek().toUpperCase().startsWith(currentDayStr.substring(0, 3))) {
                    if (!Boolean.TRUE.equals(c.getIsOff())) {
                        return new DutyInfo("Consultation", c.getAssignedRoom() != null && !c.getAssignedRoom().isEmpty() ? c.getAssignedRoom() : "Assigned");
                    }
                }
            }
        }

        return new DutyInfo("Unassigned", null);
    }

    /**
     * Returns structured duty info (type + unit) for the given doctor for TODAY,
     * ignoring the exact time. This ensures doctors can see their patients for the day
     * even if they check outside of their specific shift hours.
     */
    public DutyInfo getTodayDutyInfo(String doctorId) {
        // 1. Check Ward
        List<DoctorDutyWard> wardDuties = wardRepo.findAll();
        for (DoctorDutyWard w : wardDuties) {
            if (doctorId.equals(w.getDoctorId())) {
                if (isCurrentlyInShift(w.getDutyDate(), w.getDay(), w.getStartTime(), w.getEndTime())) {
                    return new DutyInfo("Ward", w.getUnitName() != null ? w.getUnitName() : "Assigned");
                }
            }
        }

        // 2. Check ICU
        List<DoctorDutyIcu> icuDuties = icuRepo.findAll();
        for (DoctorDutyIcu i : icuDuties) {
            if (doctorId.equals(i.getDoctorId())) {
                if (isCurrentlyInShift(i.getDutyDate(), i.getDay(), i.getStartTime(), i.getEndTime())) {
                    return new DutyInfo("ICU", i.getUnitName() != null ? i.getUnitName() : "Assigned");
                }
            }
        }

        // 3. Check OPD
        List<DoctorDutyOpd> opdDuties = opdRepo.findAll();
        for (DoctorDutyOpd o : opdDuties) {
            if (doctorId.equals(o.getDoctorId())) {
                if (isCurrentlyInShift(o.getDutyDate(), o.getDay(), o.getStartTime(), o.getEndTime())) {
                    return new DutyInfo("OPD", o.getUnitName() != null ? o.getUnitName() : "Assigned");
                }
            }
        }

        // 4. Check OT
        List<DoctorDutyOt> otDuties = otRepo.findAll();
        for (DoctorDutyOt ot : otDuties) {
            if (doctorId.equals(ot.getDoctorId())) {
                if (isCurrentlyInShift(ot.getDutyDate(), ot.getDay(), ot.getStartTime(), ot.getEndTime())) {
                    return new DutyInfo("OT", ot.getUnitName() != null ? ot.getUnitName() : "Assigned");
                }
            }
        }

        // 5. Check Consultation
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        String currentDayStr = now.getDayOfWeek().name();
        List<DoctorDutyConsultation> consDuties = consultationRepo.findAll();
        for (DoctorDutyConsultation c : consDuties) {
            if (doctorId.equals(c.getDoctorId()) && c.getDayOfWeek() != null) {
                if (c.getDayOfWeek().equalsIgnoreCase(currentDayStr) || c.getDayOfWeek().toUpperCase().startsWith(currentDayStr.substring(0, 3))) {
                    if (!Boolean.TRUE.equals(c.getIsOff())) {
                        return new DutyInfo("Consultation", c.getAssignedRoom() != null && !c.getAssignedRoom().isEmpty() ? c.getAssignedRoom() : "Assigned");
                    }
                }
            }
        }

        return new DutyInfo("Unassigned", null);
    }

    private boolean isCurrentlyInShift(String dutyDateStr, String dayStr, String startTimeStr, String endTimeStr) {
        if (startTimeStr == null || endTimeStr == null || startTimeStr.isEmpty() || endTimeStr.isEmpty()) {
            return false;
        }
        
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        java.time.LocalDate shiftDate = null;
        
        if (dutyDateStr != null && !dutyDateStr.isEmpty()) {
            try {
                String cleanDateStr = dutyDateStr.length() > 10 ? dutyDateStr.substring(0, 10) : dutyDateStr;
                shiftDate = java.time.LocalDate.parse(cleanDateStr, java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd"));
            } catch (Exception e) {}
        }
        
        if (shiftDate == null && dayStr != null && !dayStr.isEmpty()) {
            try {
                java.time.DayOfWeek targetDay = java.time.DayOfWeek.valueOf(dayStr.toUpperCase());
                shiftDate = now.toLocalDate();
                while (shiftDate.getDayOfWeek() != targetDay) {
                    shiftDate = shiftDate.minusDays(1);
                    if (now.toLocalDate().toEpochDay() - shiftDate.toEpochDay() > 6) {
                        break;
                    }
                }
            } catch (Exception e) {
                return false;
            }
        }
        
        if (shiftDate == null) return false;

        try {
            java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("h:mm a", java.util.Locale.ENGLISH);
            String cleanStart = startTimeStr.trim();
            if (cleanStart.startsWith("0")) cleanStart = cleanStart.substring(1);
            String cleanEnd = endTimeStr.trim();
            if (cleanEnd.startsWith("0")) cleanEnd = cleanEnd.substring(1);

            java.time.LocalTime startTime = java.time.LocalTime.parse(cleanStart, formatter);
            java.time.LocalTime endTime = java.time.LocalTime.parse(cleanEnd, formatter);

            java.time.LocalDateTime startDateTime = java.time.LocalDateTime.of(shiftDate, startTime);
            java.time.LocalDateTime endDateTime = java.time.LocalDateTime.of(shiftDate, endTime);

            if (!endTime.isAfter(startTime)) {
                endDateTime = endDateTime.plusDays(1);
            }

            return !now.isBefore(startDateTime) && !now.isAfter(endDateTime);
        } catch (Exception e) {
            try {
                java.time.LocalTime start = java.time.LocalTime.parse(startTimeStr.substring(0, 5), java.time.format.DateTimeFormatter.ofPattern("HH:mm"));
                java.time.LocalTime end = java.time.LocalTime.parse(endTimeStr.substring(0, 5), java.time.format.DateTimeFormatter.ofPattern("HH:mm"));
                
                java.time.LocalDateTime startDateTime = java.time.LocalDateTime.of(shiftDate, start);
                java.time.LocalDateTime endDateTime = java.time.LocalDateTime.of(shiftDate, end);
                
                if (!end.isAfter(start)) {
                    endDateTime = endDateTime.plusDays(1);
                }
                
                return !now.isBefore(startDateTime) && !now.isAfter(endDateTime);
            } catch (Exception ex) {
                return false;
            }
        }
    }
}

