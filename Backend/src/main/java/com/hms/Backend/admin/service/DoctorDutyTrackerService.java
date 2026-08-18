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
        String currentDayStr = now.getDayOfWeek().name();
        String currentDateStr = now.format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));

        // 1. Check Ward
        List<DoctorDutyWard> wardDuties = wardRepo.findAll();
        for (DoctorDutyWard w : wardDuties) {
            if (doctorId.equals(w.getDoctorId())) {
                boolean dateMatches = (w.getDutyDate() != null && w.getDutyDate().startsWith(currentDateStr)) 
                                      || (w.getDay() != null && w.getDay().equalsIgnoreCase(currentDayStr));
                if (dateMatches && isTimeBetween(currentTime, w.getStartTime(), w.getEndTime())) {
                    return "Ward: " + (w.getUnitName() != null ? w.getUnitName() : "Assigned");
                }
            }
        }

        // 2. Check ICU
        List<DoctorDutyIcu> icuDuties = icuRepo.findAll();
        for (DoctorDutyIcu i : icuDuties) {
            if (doctorId.equals(i.getDoctorId())) {
                boolean dateMatches = (i.getDutyDate() != null && i.getDutyDate().startsWith(currentDateStr)) 
                                      || (i.getDay() != null && i.getDay().equalsIgnoreCase(currentDayStr));
                if (dateMatches && isTimeBetween(currentTime, i.getStartTime(), i.getEndTime())) {
                    return "ICU: " + (i.getUnitName() != null ? i.getUnitName() : "Assigned");
                }
            }
        }

        // 3. Check OPD
        List<DoctorDutyOpd> opdDuties = opdRepo.findAll();
        for (DoctorDutyOpd o : opdDuties) {
            if (doctorId.equals(o.getDoctorId())) {
                boolean dateMatches = (o.getDutyDate() != null && o.getDutyDate().startsWith(currentDateStr)) 
                                      || (o.getDay() != null && o.getDay().equalsIgnoreCase(currentDayStr));
                if (dateMatches && isTimeBetween(currentTime, o.getStartTime(), o.getEndTime())) {
                    return "OPD: " + (o.getUnitName() != null ? o.getUnitName() : "Assigned");
                }
            }
        }

        // 4. Check OT
        List<DoctorDutyOt> otDuties = otRepo.findAll();
        for (DoctorDutyOt ot : otDuties) {
            if (doctorId.equals(ot.getDoctorId())) {
                boolean dateMatches = (ot.getDutyDate() != null && ot.getDutyDate().startsWith(currentDateStr)) 
                                      || (ot.getDay() != null && ot.getDay().equalsIgnoreCase(currentDayStr));
                if (dateMatches && isTimeBetween(currentTime, ot.getStartTime(), ot.getEndTime())) {
                    return "OT: " + (ot.getUnitName() != null ? ot.getUnitName() : "Assigned");
                }
            }
        }

        // 5. Check Consultation
        List<DoctorDutyConsultation> consDuties = consultationRepo.findAll();
        for (DoctorDutyConsultation c : consDuties) {
            if (doctorId.equals(c.getDoctorId()) && c.getDayOfWeek() != null) {
                if (c.getDayOfWeek().equalsIgnoreCase(currentDayStr) || c.getDayOfWeek().toUpperCase().startsWith(currentDayStr.substring(0, 3))) {
                    if (!Boolean.TRUE.equals(c.getIsOff())) {
                        // For Consultation, if they are not off today, just show the assigned room (ignore exact time)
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
                boolean dateMatches = (w.getDutyDate() != null && w.getDutyDate().startsWith(currentDateStr))
                                      || (w.getDay() != null && w.getDay().equalsIgnoreCase(currentDayStr));
                if (dateMatches && isTimeBetween(currentTime, w.getStartTime(), w.getEndTime())) {
                    return new DutyInfo("Ward", w.getUnitName() != null ? w.getUnitName() : "Assigned");
                }
            }
        }

        // 2. Check ICU
        List<DoctorDutyIcu> icuDuties = icuRepo.findAll();
        for (DoctorDutyIcu i : icuDuties) {
            if (doctorId.equals(i.getDoctorId())) {
                boolean dateMatches = (i.getDutyDate() != null && i.getDutyDate().startsWith(currentDateStr))
                                      || (i.getDay() != null && i.getDay().equalsIgnoreCase(currentDayStr));
                if (dateMatches && isTimeBetween(currentTime, i.getStartTime(), i.getEndTime())) {
                    return new DutyInfo("ICU", i.getUnitName() != null ? i.getUnitName() : "Assigned");
                }
            }
        }

        // 3. Check OPD
        List<DoctorDutyOpd> opdDuties = opdRepo.findAll();
        for (DoctorDutyOpd o : opdDuties) {
            if (doctorId.equals(o.getDoctorId())) {
                boolean dateMatches = (o.getDutyDate() != null && o.getDutyDate().startsWith(currentDateStr))
                                      || (o.getDay() != null && o.getDay().equalsIgnoreCase(currentDayStr));
                if (dateMatches && isTimeBetween(currentTime, o.getStartTime(), o.getEndTime())) {
                    return new DutyInfo("OPD", o.getUnitName() != null ? o.getUnitName() : "Assigned");
                }
            }
        }

        // 4. Check OT
        List<DoctorDutyOt> otDuties = otRepo.findAll();
        for (DoctorDutyOt ot : otDuties) {
            if (doctorId.equals(ot.getDoctorId())) {
                boolean dateMatches = (ot.getDutyDate() != null && ot.getDutyDate().startsWith(currentDateStr))
                                      || (ot.getDay() != null && ot.getDay().equalsIgnoreCase(currentDayStr));
                if (dateMatches && isTimeBetween(currentTime, ot.getStartTime(), ot.getEndTime())) {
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
        LocalDateTime now = LocalDateTime.now();
        String currentDayStr = now.getDayOfWeek().name();
        String currentDateStr = now.format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));

        // 1. Check Ward
        List<DoctorDutyWard> wardDuties = wardRepo.findAll();
        for (DoctorDutyWard w : wardDuties) {
            if (doctorId.equals(w.getDoctorId())) {
                boolean dateMatches = (w.getDutyDate() != null && w.getDutyDate().startsWith(currentDateStr))
                                      || (w.getDay() != null && w.getDay().equalsIgnoreCase(currentDayStr));
                if (dateMatches) {
                    return new DutyInfo("Ward", w.getUnitName() != null ? w.getUnitName() : "Assigned");
                }
            }
        }

        // 2. Check ICU
        List<DoctorDutyIcu> icuDuties = icuRepo.findAll();
        for (DoctorDutyIcu i : icuDuties) {
            if (doctorId.equals(i.getDoctorId())) {
                boolean dateMatches = (i.getDutyDate() != null && i.getDutyDate().startsWith(currentDateStr))
                                      || (i.getDay() != null && i.getDay().equalsIgnoreCase(currentDayStr));
                if (dateMatches) {
                    return new DutyInfo("ICU", i.getUnitName() != null ? i.getUnitName() : "Assigned");
                }
            }
        }

        // 3. Check OPD
        List<DoctorDutyOpd> opdDuties = opdRepo.findAll();
        for (DoctorDutyOpd o : opdDuties) {
            if (doctorId.equals(o.getDoctorId())) {
                boolean dateMatches = (o.getDutyDate() != null && o.getDutyDate().startsWith(currentDateStr))
                                      || (o.getDay() != null && o.getDay().equalsIgnoreCase(currentDayStr));
                if (dateMatches) {
                    return new DutyInfo("OPD", o.getUnitName() != null ? o.getUnitName() : "Assigned");
                }
            }
        }

        // 4. Check OT
        List<DoctorDutyOt> otDuties = otRepo.findAll();
        for (DoctorDutyOt ot : otDuties) {
            if (doctorId.equals(ot.getDoctorId())) {
                boolean dateMatches = (ot.getDutyDate() != null && ot.getDutyDate().startsWith(currentDateStr))
                                      || (ot.getDay() != null && ot.getDay().equalsIgnoreCase(currentDayStr));
                if (dateMatches) {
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

    private boolean isTimeBetween(LocalTime currentTime, String startTimeStr, String endTimeStr) {
        if (startTimeStr == null || endTimeStr == null || startTimeStr.isEmpty() || endTimeStr.isEmpty()) return true;
        try {
            DateTimeFormatter formatter = DateTimeFormatter.ofPattern("h:mm a", java.util.Locale.ENGLISH);
            
            // Clean strings (e.g. "08:00 AM" -> "8:00 AM")
            String cleanStart = startTimeStr.trim();
            if (cleanStart.startsWith("0")) cleanStart = cleanStart.substring(1);
            
            String cleanEnd = endTimeStr.trim();
            if (cleanEnd.startsWith("0")) cleanEnd = cleanEnd.substring(1);

            LocalTime start = LocalTime.parse(cleanStart, formatter);
            LocalTime end = LocalTime.parse(cleanEnd, formatter);

            if (start.isBefore(end)) {
                return !currentTime.isBefore(start) && !currentTime.isAfter(end);
            } else {
                // Shift crosses midnight (e.g. 08:00 PM to 08:00 AM)
                return !currentTime.isBefore(start) || !currentTime.isAfter(end);
            }
        } catch (Exception e) {
            // If parsing fails (maybe it's 24h format), try 24h format
            try {
                LocalTime start = LocalTime.parse(startTimeStr.substring(0, 5), DateTimeFormatter.ofPattern("HH:mm"));
                LocalTime end = LocalTime.parse(endTimeStr.substring(0, 5), DateTimeFormatter.ofPattern("HH:mm"));
                if (start.isBefore(end)) {
                    return !currentTime.isBefore(start) && !currentTime.isAfter(end);
                } else {
                    return !currentTime.isBefore(start) || !currentTime.isAfter(end);
                }
            } catch (Exception ex) {
                System.out.println("Time parse error fallback: " + ex.getMessage());
                return false;
            }
        }
    }
}

