package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.model.AdminDutyScheduleWeek;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.util.HospitalClockProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class NurseContextService {

    @Autowired
    private HospitalClockProvider clockProvider;

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private WardRepository wardRepository;

    @Autowired
    private com.hms.Backend.admin.repository.AdminDutyShiftAssignmentRepository dutyShiftAssignmentRepository;

    private static final DateTimeFormatter TIME_FORMATTER = new java.time.format.DateTimeFormatterBuilder()
            .parseCaseInsensitive()
            .appendPattern("[hh:mm a][h:mm a][hh:mma][h:mma][HH:mm:ss][H:mm:ss][HH:mm][H:mm]")
            .toFormatter(Locale.ENGLISH);

    private LocalTime parseShiftTime(String timeStr, String fallbackDefault) {
        if (timeStr != null && !timeStr.trim().isEmpty()) {
            try {
                return LocalTime.parse(timeStr.trim(), TIME_FORMATTER);
            } catch (Exception ignored) {}
        }
        if (fallbackDefault != null && !fallbackDefault.trim().isEmpty()) {
            try {
                return LocalTime.parse(fallbackDefault.trim(), TIME_FORMATTER);
            } catch (Exception ignored) {}
        }
        return null;
    }

    private List<String> resolveWardIdentifiers(String unitName) {
        List<String> codes = new ArrayList<>();
        if (unitName == null || unitName.trim().isEmpty()) {
            return codes;
        }

        String raw = unitName.trim();
        codes.add(raw);

        String baseName = raw;
        String deptCode = null;

        if (raw.contains(" (") && raw.endsWith(")")) {
            int idx = raw.indexOf(" (");
            baseName = raw.substring(0, idx).trim();
            deptCode = raw.substring(idx + 2, raw.length() - 1).trim();
        }

        if (!baseName.isEmpty() && !codes.contains(baseName)) codes.add(baseName);
        if (deptCode != null && !deptCode.isEmpty() && !codes.contains(deptCode)) codes.add(deptCode);

        for (String candidate : new ArrayList<>(codes)) {
            Optional<Ward> wardOpt = wardRepository.findByNameIgnoreCase(candidate);
            if (wardOpt.isEmpty()) wardOpt = wardRepository.findByWardCode(candidate);
            if (wardOpt.isPresent()) {
                Ward w = wardOpt.get();
                if (w.getName() != null && !codes.contains(w.getName())) codes.add(w.getName());
                if (w.getWardCode() != null && !codes.contains(w.getWardCode())) codes.add(w.getWardCode());
            }
        }
        return codes;
    }

    public void requireActiveDuty(String nurseId) {
        NurseContextDto context = getContextForNurse(nurseId);
        if ("NO_ACTIVE_DUTY".equals(context.getDutyContextStatus())) {
            throw new com.hms.Backend.nurse.exception.NurseDutyException(org.springframework.http.HttpStatus.FORBIDDEN, "NO_ACTIVE_DUTY");
        } else if ("CONFLICT".equals(context.getDutyContextStatus())) {
            throw new com.hms.Backend.nurse.exception.NurseDutyException(org.springframework.http.HttpStatus.CONFLICT, "DUTY_CONFLICT");
        } else if ("INVALID_DUTY_SCHEDULE".equals(context.getDutyContextStatus())) {
            throw new com.hms.Backend.nurse.exception.NurseDutyException(org.springframework.http.HttpStatus.CONFLICT, "INVALID_DUTY_SCHEDULE");
        }
    }

    public NurseContextDto getContextForNurse(String nurseId) {

        if (nurseId == null || nurseId.trim().isEmpty()) {
            throw new RuntimeException("Nurse ID is required to fetch context.");
        }

        Nurse nurse = nurseRepository.findByNurseId(nurseId)
                .orElseThrow(() -> new RuntimeException("Nurse not found for ID: " + nurseId));


        NurseContextDto dto = new NurseContextDto();
        dto.setNurseId(nurse.getNurseId());
        dto.setNurseName(nurse.getName());
        dto.setEmail(nurse.getEmail());
        dto.setRole("NURSE");
        
        String category = nurse.getNurseCategory() != null ? nurse.getNurseCategory() : nurse.getNurseType();
        dto.setNurseType(category != null ? category : "Normal Nurse");
        dto.setNurseCategory(category);
        dto.setDepartmentId(nurse.getDepartmentId());
        dto.setDepartmentType(nurse.getDepartmentType());
        dto.setDepartmentName(nurse.getDepartmentName());

        LocalDateTime nowDateTime = LocalDateTime.now(clockProvider.getClock());
        LocalDate today = nowDateTime.toLocalDate();
        LocalDate yesterday = today.minusDays(1);

        List<com.hms.Backend.admin.model.AdminDutyShiftAssignment> relevantAssignments = new ArrayList<>();
        if ("HEAD_NURSE".equalsIgnoreCase(category) || "Head Nurse".equalsIgnoreCase(category)) {
            LocalDate monthStart = today.withDayOfMonth(1);
            LocalDate proxyToday = today.getDayOfMonth() <= 15 ? monthStart : monthStart.plusDays(1);
            LocalDate yesterdayMonthStart = yesterday.withDayOfMonth(1);
            LocalDate proxyYesterday = yesterday.getDayOfMonth() <= 15 ? yesterdayMonthStart : yesterdayMonthStart.plusDays(1);

            List<com.hms.Backend.admin.model.AdminDutyShiftAssignment> hna = new ArrayList<>();
            hna.addAll(dutyShiftAssignmentRepository.findByDutyDate(proxyToday));
            if (!proxyToday.equals(proxyYesterday)) {
                hna.addAll(dutyShiftAssignmentRepository.findByDutyDate(proxyYesterday));
            }
            
            for (var a : hna) {
                if (nurseId.equals(a.getStaffId()) && a.getShift() != null) {
                    com.hms.Backend.admin.model.AdminDutyShiftAssignment mapped = new com.hms.Backend.admin.model.AdminDutyShiftAssignment();
                    mapped.setId(a.getId());
                    mapped.setShift(a.getShift());
                    mapped.setStaffId(a.getStaffId());
                    if (a.getDutyDate().equals(proxyToday)) {
                        mapped.setDutyDate(today);
                    } else {
                        mapped.setDutyDate(yesterday);
                    }
                    relevantAssignments.add(mapped);
                }
            }
        } else {
            List<com.hms.Backend.admin.model.AdminDutyShiftAssignment> allAssignments = new ArrayList<>();
            allAssignments.addAll(dutyShiftAssignmentRepository.findByDutyDate(today));
            allAssignments.addAll(dutyShiftAssignmentRepository.findByDutyDate(yesterday));
            for (var a : allAssignments) {
                if (nurseId.equals(a.getStaffId()) && a.getShift() != null) {
                    relevantAssignments.add(a);
                }
            }
        }

        List<com.hms.Backend.admin.model.AdminDutyShiftAssignment> activeAssignments = new ArrayList<>();
        boolean isMalformed = false;

        for (var a : relevantAssignments) {
            com.hms.Backend.admin.model.AdminDutyScheduleShift shift = a.getShift();
            if (shift == null) continue;
            
            String label = shift.getShiftLabel() != null ? shift.getShiftLabel().trim().toLowerCase() : "";
            String defaultStart = label.contains("night") ? "12:00 PM" : "12:00 AM";
            String defaultEnd = label.contains("night") ? "12:00 AM" : "12:00 PM";
            
            LocalTime start = parseShiftTime(shift.getStartTime(), defaultStart);
            LocalTime end = parseShiftTime(shift.getEndTime(), defaultEnd);
            
            if (start == null || end == null || start.equals(end)) {
                isMalformed = true;
                break;
            }
            
            try {
                LocalDateTime startDateTime = LocalDateTime.of(a.getDutyDate(), start);
                LocalDateTime endDateTime = LocalDateTime.of(a.getDutyDate(), end);
                
                if (start.isAfter(end)) {
                    endDateTime = endDateTime.plusDays(1);
                }

                if ((nowDateTime.isEqual(startDateTime) || nowDateTime.isAfter(startDateTime)) && nowDateTime.isBefore(endDateTime)) {
                    activeAssignments.add(a);
                }
            } catch (Exception e) {
                isMalformed = true;
                break;
            }
        }

        if (isMalformed) {
            dto.setDutyContextStatus("INVALID_DUTY_SCHEDULE");
        } else if (activeAssignments.isEmpty()) {
            dto.setDutyContextStatus("NO_ACTIVE_DUTY");
            
            // Find next upcoming shift
            LocalDateTime nextShiftTime = null;
            for (var a : relevantAssignments) {
                com.hms.Backend.admin.model.AdminDutyScheduleShift shift = a.getShift();
                if (shift == null) continue;
                String label = shift.getShiftLabel() != null ? shift.getShiftLabel().trim().toLowerCase() : "";
                String defaultStart = label.contains("night") ? "12:00 PM" : "12:00 AM";
                LocalTime start = parseShiftTime(shift.getStartTime(), defaultStart);
                if (start != null) {
                    LocalDateTime startDateTime = LocalDateTime.of(a.getDutyDate(), start);
                    if (startDateTime.isAfter(nowDateTime)) {
                        if (nextShiftTime == null || startDateTime.isBefore(nextShiftTime)) {
                            nextShiftTime = startDateTime;
                        }
                    }
                }
            }
            
            if (nextShiftTime == null) {
                // If not found today/yesterday, look into the future horizon
                List<com.hms.Backend.admin.model.AdminDutyShiftAssignment> futureAssignments = dutyShiftAssignmentRepository.findByStaffIdAndDutyDateAfter(nurseId, today);
                for (var a : futureAssignments) {
                    com.hms.Backend.admin.model.AdminDutyScheduleShift shift = a.getShift();
                    if (shift == null) continue;
                    String label = shift.getShiftLabel() != null ? shift.getShiftLabel().trim().toLowerCase() : "";
                    String defaultStart = label.contains("night") ? "12:00 PM" : "12:00 AM";
                    LocalTime start = parseShiftTime(shift.getStartTime(), defaultStart);
                    if (start != null) {
                        LocalDateTime startDateTime = LocalDateTime.of(a.getDutyDate(), start);
                        if (startDateTime.isAfter(nowDateTime)) {
                            if (nextShiftTime == null || startDateTime.isBefore(nextShiftTime)) {
                                nextShiftTime = startDateTime;
                            }
                        }
                    }
                }
            }
            
            if (nextShiftTime != null) {
                dto.setNextShiftStart(nextShiftTime.atZone(clockProvider.getClock().getZone()).toOffsetDateTime().toString());
            }
        } else if (activeAssignments.size() > 1) {
            dto.setDutyContextStatus("CONFLICT");
        } else {
            dto.setDutyContextStatus("ACTIVE");
            var activeAssignment = activeAssignments.get(0);
            var shift = activeAssignment.getShift();
            
            dto.setShiftId(shift.getId());
            dto.setShiftLabel(shift.getShiftLabel());
            dto.setShiftDate(activeAssignment.getDutyDate().toString());
            
            try {
                String label = shift.getShiftLabel() != null ? shift.getShiftLabel().trim().toLowerCase() : "";
                String defaultStart = label.contains("night") ? "12:00 PM" : "12:00 AM";
                String defaultEnd = label.contains("night") ? "12:00 AM" : "12:00 PM";
                LocalTime start = parseShiftTime(shift.getStartTime(), defaultStart);
                LocalTime end = parseShiftTime(shift.getEndTime(), defaultEnd);
                if (start != null && end != null) {
                    LocalDateTime startDateTime = LocalDateTime.of(activeAssignment.getDutyDate(), start);
                    LocalDateTime endDateTime = LocalDateTime.of(activeAssignment.getDutyDate(), end);
                    if (start.isAfter(end)) endDateTime = endDateTime.plusDays(1);
                    
                    dto.setActiveShiftStart(startDateTime.atZone(clockProvider.getClock().getZone()).toOffsetDateTime().toString());
                    dto.setActiveShiftEnd(endDateTime.atZone(clockProvider.getClock().getZone()).toOffsetDateTime().toString());
                }
            } catch (Exception e) {}
            
            if (shift.getUnit() != null) {
                String unitName = shift.getUnit().getUnitName();
                dto.setTargetName(unitName);
                
                List<String> resolved = resolveWardIdentifiers(unitName);
                String wardCode = resolved.size() > 1 ? resolved.get(1) : (resolved.size() > 0 ? resolved.get(0) : unitName);
                
                dto.setAssignedWardCode(wardCode);
                dto.setWardCode(wardCode);
                
                Optional<Ward> targetWardOpt = wardRepository.findByNameIgnoreCase(wardCode);
                if (targetWardOpt.isEmpty()) targetWardOpt = wardRepository.findByWardCode(wardCode);
                if (targetWardOpt.isPresent()) {
                    Ward targetWard = targetWardOpt.get();
                    dto.setTargetId(targetWard.getId());
                    dto.setTargetType("WARD");
                    dto.setClinicalAreaType(targetWard.getClinicalAreaType());
                    
                    if (targetWard.getDepartmentId() != null) {
                        dto.setAssignedDepartmentId(targetWard.getDepartmentId());
                        dto.setAssignedDepartmentName(targetWard.getDepartmentName());
                        dto.setAssignedDepartmentCode(targetWard.getDepartmentCode());
                    }
                }
                
                // Consultation Check
                AdminDutyScheduleWeek week = shift.getUnit().getScheduleWeek();
                if (week != null && "Nurses".equalsIgnoreCase(week.getStaffType())) {
                    if ("CONSULTATION_NURSE".equalsIgnoreCase(week.getMainCategory()) ||
                        ("Outpatient (OPD)".equalsIgnoreCase(week.getMainCategory()) && "Doctor Consultation".equalsIgnoreCase(week.getOpdType()))) {
                        dto.setClinicalAreaType("DOCTOR_CONSULTATION");
                    }
                }
            }
        }
        
        List<String> activeShifts = new ArrayList<>();
        List<String> allCodes = new ArrayList<>();
        for(var a : relevantAssignments) {
           var s = a.getShift();
           if (s != null) {
               activeShifts.add(s.getShiftLabel() + (s.getUnit() != null ? " - " + s.getUnit().getUnitName() : ""));
               if (s.getUnit() != null) {
                   List<String> resolved = resolveWardIdentifiers(s.getUnit().getUnitName());
                   for (String code : resolved) {
                       if (!allCodes.contains(code)) allCodes.add(code);
                   }
               }
           }
        }
        dto.setShiftAssignments(activeShifts);
        dto.setAllAssignedWardCodes(allCodes);
        
        // Final Assignment Type Calculation
        String assignmentType = category != null ? category : "STAFF_NURSE";
        if ("HEAD_NURSE".equalsIgnoreCase(category)) {
            dto.setPermissions(Arrays.asList("GLOBAL_NURSING_OVERVIEW", "NURSE_COVERAGE", "CLINICAL_AREA_COVERAGE", "SHIFT_COVERAGE", "NOTIFICATIONS", "SETTINGS"));
        } else if ("STAFF_NURSE".equalsIgnoreCase(category)) {
            if (dto.getIsIncharge() && "INPATIENT_WARD".equals(dto.getClinicalAreaType())) {
                assignmentType = "WARD_INCHARGE_NURSE";
                dto.setPermissions(Arrays.asList("WARD_OVERVIEW", "WARD_PATIENTS", "WARD_ROOMS", "WARD_NURSE_COVERAGE", "VITALS", "DAILY_NOTES", "TRANSFER_COORDINATION", "DISCHARGE_COORDINATION", "NOTIFICATIONS", "SETTINGS"));
            } else {
                dto.setPermissions(Arrays.asList("ASSIGNED_WARD", "WARD_PATIENTS", "VITALS", "DAILY_NOTES", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
            }
        } else if ("ICU_NURSE".equalsIgnoreCase(category)) {
            if (dto.getIsIncharge()) {
                assignmentType = "ICU_INCHARGE_NURSE";
                dto.setPermissions(Arrays.asList("ICU_UNIT", "ICU_PATIENTS", "CRITICAL_VITALS", "ICU_ALERTS", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
            } else {
                dto.setPermissions(Arrays.asList("ICU_UNIT", "ICU_PATIENTS", "CRITICAL_VITALS", "ICU_ALERTS", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
            }
        } else if ("OT_NURSE".equalsIgnoreCase(category)) {
            dto.setPermissions(Arrays.asList("OT_ROOM", "OT_SCHEDULE", "SURGERY_CASES", "OT_TASKS", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
        } else if ("DRESSING_NURSE".equalsIgnoreCase(category)) {
            dto.setPermissions(Arrays.asList("DRESSING_ROOM", "DRESSING_TASKS", "WOUND_NOTES", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
        } else if ("OUTPATIENT_NURSE".equalsIgnoreCase(category)) {
            if ("DOCTOR_CONSULTATION".equals(dto.getClinicalAreaType())) {
                 assignmentType = "CONSULTATION_NURSE";
            }
            dto.setPermissions(Arrays.asList("OPD_ROOM", "OPD_QUEUE", "PRE_CONSULTATION", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
        } else {
            assignmentType = "STAFF_NURSE";
            dto.setPermissions(Arrays.asList("ASSIGNED_WARD", "WARD_PATIENTS", "VITALS", "DAILY_NOTES", "OWN_SCHEDULE", "NOTIFICATIONS", "SETTINGS"));
        }

        dto.setAssignmentType(assignmentType);
        dto.setFeatures(dto.getPermissions());
        
        return dto;
    }
}
