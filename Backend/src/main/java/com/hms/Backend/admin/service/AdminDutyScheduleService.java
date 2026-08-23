package com.hms.Backend.admin.service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Collections;
import java.util.Set;
import java.util.HashSet;
import java.util.stream.Collectors;

import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.model.ConsultationRoom;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.repository.ConsultationRoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.hms.Backend.admin.model.DoctorConsultationFee;
import com.hms.Backend.admin.model.DoctorDutyConsultation;
import com.hms.Backend.admin.model.AdminDutyScheduleShift;
import com.hms.Backend.admin.model.AdminDutyScheduleUnit;
import com.hms.Backend.admin.model.AdminDutyScheduleWeek;
import com.hms.Backend.admin.model.AdminDutyShiftAssignment;
import com.hms.Backend.admin.repository.AdminDutyScheduleWeekRepository;
import com.hms.Backend.admin.repository.DoctorConsultationFeeRepository;
import com.hms.Backend.admin.repository.DoctorDutyConsultationRepository;
import com.hms.Backend.lab.model.LabTechnicianNotification;
import com.hms.Backend.lab.repository.LabTechnicianNotificationRepository;

@Service
public class AdminDutyScheduleService {

    private final AdminDutyScheduleWeekRepository weekRepository;
    private final DoctorConsultationFeeRepository doctorFeeRepository;
    private final DoctorDutyConsultationRepository doctorDutyRepository;
    private final ObjectMapper objectMapper;
    private final LabTechnicianNotificationRepository labTechnicianNotificationRepository;
    private final com.hms.Backend.nurse.repository.NurseNotificationRepository nurseNotificationRepository;
    private final WardRepository wardRepository;
    private final com.hms.Backend.admin.repository.BedRepository bedRepository;
    private final DepartmentRepository departmentRepository;
    private final ConsultationRoomRepository consultationRoomRepository;

    public AdminDutyScheduleService(
            AdminDutyScheduleWeekRepository weekRepository,
            DoctorConsultationFeeRepository doctorFeeRepository,
            DoctorDutyConsultationRepository doctorDutyRepository,
            ObjectMapper objectMapper,
            LabTechnicianNotificationRepository labTechnicianNotificationRepository,
            com.hms.Backend.nurse.repository.NurseNotificationRepository nurseNotificationRepository,
            WardRepository wardRepository,
            com.hms.Backend.admin.repository.BedRepository bedRepository,
            DepartmentRepository departmentRepository,
            ConsultationRoomRepository consultationRoomRepository) {
        this.weekRepository = weekRepository;
        this.doctorFeeRepository = doctorFeeRepository;
        this.doctorDutyRepository = doctorDutyRepository;
        this.objectMapper = objectMapper;
        this.labTechnicianNotificationRepository = labTechnicianNotificationRepository;
        this.nurseNotificationRepository = nurseNotificationRepository;
        this.wardRepository = wardRepository;
        this.bedRepository = bedRepository;
        this.departmentRepository = departmentRepository;
        this.consultationRoomRepository = consultationRoomRepository;
    }

    /**
     * Gets the schedule for a specific staff type and week.
     */
    public Optional<AdminDutyScheduleWeek> getWeek(String staffType, String weekStart, String mainCategory, String opdType) {
        LocalDate startDate = parseWeekStart(weekStart);
        Optional<AdminDutyScheduleWeek> optWeek = weekRepository.findFirstByStaffTypeIgnoreCaseAndWeekStartDateAndMainCategoryAndOpdTypeOrderByIdDesc(staffType, startDate, mainCategory, opdType);
        
        optWeek.ifPresent(week -> {
            if ("Nurses".equalsIgnoreCase(staffType) && ("Inpatient (IPD)".equalsIgnoreCase(mainCategory) || "STAFF_NURSE".equalsIgnoreCase(mainCategory))) {
                if (syncMissingClinicalAreaWards(week, "INPATIENT_WARD")) {
                    weekRepository.save(week);
                }
            } else if ("Nurses".equalsIgnoreCase(staffType) && "ICU_NURSE".equalsIgnoreCase(mainCategory)) {
                if (syncMissingClinicalAreaWards(week, "ICU_UNIT")) {
                    weekRepository.save(week);
                }
            } else if ("Nurses".equalsIgnoreCase(staffType) && "OT_NURSE".equalsIgnoreCase(mainCategory)) {
                if (syncMissingOtRooms(week)) {
                    weekRepository.save(week);
                }
            } else if ("Nurses".equalsIgnoreCase(staffType) && "DRESSING_NURSE".equalsIgnoreCase(mainCategory)) {
                if (syncMissingDressingRooms(week)) {
                    weekRepository.save(week);
                }
            } else if ("Nurses".equalsIgnoreCase(staffType) && ("OUTPATIENT_NURSE".equalsIgnoreCase(mainCategory) || "Outpatient Nurse".equalsIgnoreCase(mainCategory))) {
                if (syncMissingOpdRooms(week)) {
                    weekRepository.save(week);
                }
            } else if ("Nurses".equalsIgnoreCase(staffType) && ("Head Nurse".equalsIgnoreCase(mainCategory) || "HEAD_NURSE".equalsIgnoreCase(mainCategory))) {
                if (syncHeadNurseMonth(week)) {
                    weekRepository.save(week);
                }
            } else if ("Nurses".equalsIgnoreCase(staffType) && (("Outpatient (OPD)".equalsIgnoreCase(mainCategory) && "Doctor Consultation".equalsIgnoreCase(opdType)) || "CONSULTATION_NURSE".equalsIgnoreCase(mainCategory))) {
                syncDoctorConsultation(week);
                weekRepository.save(week);
            }
        });
        
        return optWeek;
    }

    public List<AdminDutyScheduleWeek> getAllWeeks() {
        return weekRepository.findAll();
    }

    @Transactional
    public AdminDutyScheduleWeek upsertWeek(String staffType, String weekStart, String mainCategory, String opdType, ArrayNode sections) {
        LocalDate startDate = parseWeekStart(weekStart);
        AdminDutyScheduleWeek week = weekRepository
            .findFirstByStaffTypeIgnoreCaseAndWeekStartDateAndMainCategoryAndOpdTypeOrderByIdDesc(staffType, startDate, mainCategory, opdType)
            .orElseGet(() -> {
                AdminDutyScheduleWeek newWeek = new AdminDutyScheduleWeek();
                newWeek.setStaffType(staffType);
                newWeek.setWeekStartDate(startDate);
                newWeek.setWeekEndDate(startDate.plusDays(7));
                newWeek.setMainCategory(mainCategory);
                newWeek.setOpdType(opdType);
                return newWeek;
            });

        updateWeekEntitiesFromJson(week, sections);
        return weekRepository.save(week);
    }

    @Transactional
    public void deleteByStaffType(String staffType, String mainCategory, String opdType) {
        weekRepository.deleteByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(staffType, mainCategory, opdType);
    }

    /**
     * Deletes a specific section (unit) across ALL weeks for a staff category.
     * This ensures that if you delete 'General Ward', it is removed everywhere.
     */
    @Transactional
    public void deleteSectionAcrossWeeks(String staffType, String mainCategory, String opdType, String sectionTitle) {
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(staffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            week.getUnits().removeIf(u -> u.getUnitName().equals(sectionTitle));
            weekRepository.save(week);
        }
    }

    @Transactional
    public void addSectionAcrossWeeks(String staffType, String mainCategory, String opdType, String title, String badge, String dotColor) {
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(staffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            AdminDutyScheduleUnit unit = new AdminDutyScheduleUnit();
            unit.setScheduleWeek(week);
            unit.setUnitName(title);
            unit.setBadge(badge != null ? badge : "Draft Mode");
            unit.setDotColor(dotColor != null ? dotColor : "bg-amber-400");
            week.getUnits().add(unit);
            weekRepository.save(week);
        }
    }

    @Transactional
    public void renameSectionAcrossWeeks(String staffType, String mainCategory, String opdType, String oldTitle, String newTitle) {
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(staffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            for (AdminDutyScheduleUnit unit : week.getUnits()) {
                if (unit.getUnitName().equals(oldTitle)) {
                    unit.setUnitName(newTitle);
                }
            }
            weekRepository.save(week);
        }
    }

    @Transactional
    public void notifyUnitWeek(String staffType, String weekStart, String unitName, String mainCategory, String opdType) {
        if ("Nurses".equalsIgnoreCase(staffType)) {
            notifyNurseUnitWeek(weekStart, unitName, mainCategory, opdType);
            return;
        }

        LocalDate startDate = parseWeekStart(weekStart);
        // The weekStart key is a Sunday, but the UI week represents Monday to Sunday
        LocalDate displayStart = startDate.plusDays(1);
        String weekRangeStr = displayStart.format(DateTimeFormatter.ofPattern("MMM dd")) + " - " + 
                              displayStart.plusDays(6).format(DateTimeFormatter.ofPattern("MMM dd, yyyy"));
        
        List<AdminDutyScheduleWeek> weeks = weekRepository.findByStaffTypeIgnoreCaseAndWeekStartDate("Lab Technicians", startDate);
        if (weeks.isEmpty()) return;

        // Since Lab Techs only have one category, we can safely just use the first match
        AdminDutyScheduleWeek week = weeks.get(0);
        Optional<AdminDutyScheduleUnit> unitOpt = week.getUnits().stream().filter(u -> u.getUnitName().equalsIgnoreCase(unitName)).findFirst();
        if (unitOpt.isEmpty()) return;

        AdminDutyScheduleUnit unit = unitOpt.get();
        
        // Group by labTechId -> List of shift descriptions
        Map<String, List<String>> techSchedule = new HashMap<>();
        
        for (AdminDutyScheduleShift shift : unit.getShifts()) {
            String timeStr = shift.getStartTime() + (shift.getEndTime() != null && !shift.getEndTime().isEmpty() ? " - " + shift.getEndTime() : "");
            for (AdminDutyShiftAssignment assignment : shift.getAssignments()) {
                String staffId = assignment.getStaffId();
                String dayStr = assignment.getDutyDate().getDayOfWeek().toString().charAt(0) + 
                                assignment.getDutyDate().getDayOfWeek().toString().substring(1).toLowerCase() + 
                                " (" + assignment.getDutyDate().format(DateTimeFormatter.ofPattern("MMM dd")) + ")";
                
                // Prepend sortable date and time (e.g. 2026-06-22_09:00|)
                String sortPrefix = assignment.getDutyDate().toString() + "_" + shift.getStartTime() + "|";
                String shiftDesc = sortPrefix + dayStr + " : " + timeStr;
                
                techSchedule.computeIfAbsent(staffId, k -> new ArrayList<>()).add(shiftDesc);
            }
        }
        
        // Fetch all previous notifications for this unit and week
        List<LabTechnicianNotification> prevNotifs = 
            labTechnicianNotificationRepository.findByUnitNameAndWeekStartDate(unitName, startDate);
            
        Map<String, LabTechnicianNotification> prevNotifsMap = new HashMap<>();
        for (LabTechnicianNotification n : prevNotifs) {
            // keep the latest one for each tech
            if (!prevNotifsMap.containsKey(n.getLabTechId()) || n.getCreatedAt().isAfter(prevNotifsMap.get(n.getLabTechId()).getCreatedAt())) {
                prevNotifsMap.put(n.getLabTechId(), n);
            }
        }
        
        // 1. Process all current assignments
        for (Map.Entry<String, List<String>> entry : techSchedule.entrySet()) {
            String staffId = entry.getKey();
            List<String> rawShifts = entry.getValue();
            rawShifts.sort(String::compareTo); // Sort by prefix "YYYY-MM-DD_HH:MM|"
            
            List<String> formattedShifts = new ArrayList<>();
            for (String s : rawShifts) {
                formattedShifts.add(s.substring(s.indexOf('|') + 1));
            }
            String newScheduleStr = String.join("\n", formattedShifts);
            
            LabTechnicianNotification lastNotif = prevNotifsMap.get(staffId);
            
            if (lastNotif != null && newScheduleStr.equals(lastNotif.getScheduleHash())) {
                // No change
                prevNotifsMap.remove(staffId);
                continue;
            }
            
            // Create new notification
            LabTechnicianNotification n = new LabTechnicianNotification();
            n.setLabTechId(staffId);
            n.setUnitName(unitName);
            n.setWeekStartDate(startDate);
            n.setScheduleHash(newScheduleStr);
            
            if (lastNotif == null) {
                n.setTitle("New Weekly Duty Schedule");
                n.setType("NEW_SCHEDULE");
                n.setMessage("You have been assigned to " + unitName + " for the week of " + weekRangeStr + ".\n" + newScheduleStr);
            } else {
                n.setTitle("Updated Weekly Duty Schedule");
                n.setType("UPDATED_SCHEDULE");
                n.setMessage("Your schedule for " + unitName + " for the week of " + weekRangeStr + " has been updated.\n" + newScheduleStr);
            }
            labTechnicianNotificationRepository.save(n);
            prevNotifsMap.remove(staffId); // Remove from map so we know who is left
        }
        
        // 2. Anyone left in prevNotifsMap was removed from all shifts
        for (Map.Entry<String, LabTechnicianNotification> entry : prevNotifsMap.entrySet()) {
            String staffId = entry.getKey();
            LabTechnicianNotification lastNotif = entry.getValue();
            
            if ("No shifts assigned".equals(lastNotif.getScheduleHash())) {
                continue; // Already notified of removal
            }
            
            LabTechnicianNotification n = new LabTechnicianNotification();
            n.setLabTechId(staffId);
            n.setUnitName(unitName);
            n.setWeekStartDate(startDate);
            n.setScheduleHash("No shifts assigned");
            n.setTitle("Updated Weekly Duty Schedule");
            n.setType("UPDATED_SCHEDULE");
            n.setMessage("You no longer have any shifts assigned for " + unitName + " for the week of " + weekRangeStr + ".");
            labTechnicianNotificationRepository.save(n);
        }
    }

    private boolean isNurseCategoryMatch(String wMainCat, String wOpdType, String safeMainCat, String safeOpdType) {
        if (wMainCat == null) wMainCat = "";
        if (wOpdType == null) wOpdType = "";
        if (safeMainCat == null) safeMainCat = "";
        if (safeOpdType == null) safeOpdType = "";

        if (wMainCat.equalsIgnoreCase(safeMainCat) && wOpdType.equalsIgnoreCase(safeOpdType)) {
            return true;
        }

        // Inpatient Wards
        boolean isWInpatient = wMainCat.equalsIgnoreCase("Inpatient (IPD)") || wMainCat.equalsIgnoreCase("STAFF_NURSE") || wMainCat.equalsIgnoreCase("INPATIENT_NURSE");
        boolean isTargetInpatient = safeMainCat.equalsIgnoreCase("Inpatient (IPD)") || safeMainCat.equalsIgnoreCase("STAFF_NURSE") || safeMainCat.equalsIgnoreCase("INPATIENT_NURSE");
        if (isWInpatient && isTargetInpatient) return true;

        // Head Nurse
        boolean isWHead = wMainCat.equalsIgnoreCase("Head Nurse") || wMainCat.equalsIgnoreCase("HEAD_NURSE");
        boolean isTargetHead = safeMainCat.equalsIgnoreCase("Head Nurse") || safeMainCat.equalsIgnoreCase("HEAD_NURSE");
        if (isWHead && isTargetHead) return true;

        // Doctor Consultation
        boolean isWCons = wMainCat.equalsIgnoreCase("CONSULTATION_NURSE") || (wMainCat.equalsIgnoreCase("Outpatient (OPD)") && wOpdType.equalsIgnoreCase("Doctor Consultation"));
        boolean isTargetCons = safeMainCat.equalsIgnoreCase("CONSULTATION_NURSE") || (safeMainCat.equalsIgnoreCase("Outpatient (OPD)") && safeOpdType.equalsIgnoreCase("Doctor Consultation"));
        if (isWCons && isTargetCons) return true;

        // Outpatient Room Nurse
        boolean isWOpd = wMainCat.equalsIgnoreCase("OUTPATIENT_NURSE") || wMainCat.equalsIgnoreCase("Outpatient Nurse") || (wMainCat.equalsIgnoreCase("Outpatient (OPD)") && !wOpdType.equalsIgnoreCase("Doctor Consultation"));
        boolean isTargetOpd = safeMainCat.equalsIgnoreCase("OUTPATIENT_NURSE") || safeMainCat.equalsIgnoreCase("Outpatient Nurse") || (safeMainCat.equalsIgnoreCase("Outpatient (OPD)") && !safeOpdType.equalsIgnoreCase("Doctor Consultation"));
        if (isWOpd && isTargetOpd) return true;

        // OT Nurse
        boolean isWOt = wMainCat.equalsIgnoreCase("OT_NURSE") || wMainCat.equalsIgnoreCase("Operation Theater");
        boolean isTargetOt = safeMainCat.equalsIgnoreCase("OT_NURSE") || safeMainCat.equalsIgnoreCase("Operation Theater");
        if (isWOt && isTargetOt) return true;

        // ICU Nurse
        boolean isWIcu = wMainCat.equalsIgnoreCase("ICU_NURSE") || wMainCat.equalsIgnoreCase("Intensive Care Unit (ICU)") || wMainCat.equalsIgnoreCase("ICU Unit");
        boolean isTargetIcu = safeMainCat.equalsIgnoreCase("ICU_NURSE") || safeMainCat.equalsIgnoreCase("Intensive Care Unit (ICU)") || safeMainCat.equalsIgnoreCase("ICU Unit");
        if (isWIcu && isTargetIcu) return true;

        // Dressing Nurse
        boolean isWDress = wMainCat.equalsIgnoreCase("DRESSING_NURSE") || wMainCat.equalsIgnoreCase("Dressing Room");
        boolean isTargetDress = safeMainCat.equalsIgnoreCase("DRESSING_NURSE") || safeMainCat.equalsIgnoreCase("Dressing Room");
        if (isWDress && isTargetDress) return true;

        return false;
    }

    private void notifyNurseUnitWeek(String weekStart, String unitName, String mainCategory, String opdType) {
        LocalDate startDate = parseWeekStart(weekStart);
        LocalDate displayStart = startDate.plusDays(1);
        String weekRangeStr = displayStart.format(DateTimeFormatter.ofPattern("MMMM dd")) + " - " + 
                              displayStart.plusDays(6).format(DateTimeFormatter.ofPattern("MMMM dd, yyyy"));
        
        String safeMainCat = (mainCategory != null) ? mainCategory : "";
        String safeOpdType = (opdType != null) ? opdType : "";
        
        System.out.println("notifyNurseUnitWeek called with unitName=" + unitName + ", mainCategory=" + safeMainCat + ", opdType=" + safeOpdType);
        
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndWeekStartDate("Nurses", startDate);
        AdminDutyScheduleWeek matchedWeek = null;
        for (AdminDutyScheduleWeek w : allWeeks) {
            String wMainCat = w.getMainCategory() != null ? w.getMainCategory() : "";
            String wOpdType = w.getOpdType() != null ? w.getOpdType() : "";
            if (isNurseCategoryMatch(wMainCat, wOpdType, safeMainCat, safeOpdType)) {
                matchedWeek = w;
                break;
            }
        }
        
        if (matchedWeek == null) {
            System.out.println("No schedule week found for Nurses, startDate=" + startDate + ", mainCategory=" + safeMainCat + ", opdType=" + safeOpdType);
            return;
        }

        AdminDutyScheduleWeek week = matchedWeek;
        Optional<AdminDutyScheduleUnit> unitOpt = week.getUnits().stream().filter(u -> u.getUnitName().equalsIgnoreCase(unitName)).findFirst();
        if (unitOpt.isEmpty()) {
            System.out.println("Unit not found in schedule: " + unitName);
            return;
        }

        System.out.println("Found unit! Assignments size: " + unitOpt.get().getShifts().size());
        AdminDutyScheduleUnit unit = unitOpt.get();
        Map<String, List<String>> techSchedule = new HashMap<>();
        
        for (AdminDutyScheduleShift shift : unit.getShifts()) {
            String timeStr = shift.getStartTime() + (shift.getEndTime() != null && !shift.getEndTime().isEmpty() ? " - " + shift.getEndTime() : "");
            String headNurseTimeStr = shift.getStartTime().replace(":", ".") + " to " + (shift.getEndTime() != null ? shift.getEndTime().replace(":", ".") : "");
            
            for (AdminDutyShiftAssignment assignment : shift.getAssignments()) {
                String staffId = assignment.getStaffId();
                String sortPrefix = assignment.getDutyDate().toString() + "_" + shift.getStartTime() + "|";
                String shiftDesc;
                
                if ("Head Nurse".equalsIgnoreCase(safeMainCat) || "HEAD_NURSE".equalsIgnoreCase(safeMainCat)) {
                    String monthName = startDate.plusDays(1).format(DateTimeFormatter.ofPattern("MMMM"));
                    int lastDay = startDate.plusDays(1).lengthOfMonth();
                    if (assignment.getDutyDate().getDayOfWeek() == java.time.DayOfWeek.MONDAY) {
                        shiftDesc = sortPrefix + monthName + " 1 - " + monthName + " 15 " + headNurseTimeStr;
                    } else {
                        shiftDesc = sortPrefix + monthName + " 16 - " + monthName + " " + lastDay + " " + headNurseTimeStr;
                    }
                } else {
                    String dayStr = assignment.getDutyDate().getDayOfWeek().toString().charAt(0) + 
                                    assignment.getDutyDate().getDayOfWeek().toString().substring(1).toLowerCase() + 
                                    " (" + assignment.getDutyDate().format(DateTimeFormatter.ofPattern("MMM dd")) + ")";
                    shiftDesc = sortPrefix + dayStr + " : " + timeStr;
                }
                
                techSchedule.computeIfAbsent(staffId, k -> new ArrayList<>()).add(shiftDesc);
            }
        }
        
        List<com.hms.Backend.nurse.model.NurseNotification> prevNotifs = 
            nurseNotificationRepository.findByUnitNameAndWeekStartDate(unitName, startDate);
            
        Map<String, com.hms.Backend.nurse.model.NurseNotification> prevNotifsMap = new HashMap<>();
        for (com.hms.Backend.nurse.model.NurseNotification n : prevNotifs) {
            if (!prevNotifsMap.containsKey(n.getNurseId()) || n.getCreatedAt().isAfter(prevNotifsMap.get(n.getNurseId()).getCreatedAt())) {
                prevNotifsMap.put(n.getNurseId(), n);
            }
        }
        
        String baseMessage = "";
        String contextLabel = ""; // used for "updated" message
        if ("Head Nurse".equalsIgnoreCase(safeMainCat) || "HEAD_NURSE".equalsIgnoreCase(safeMainCat)) {
            String monthName = startDate.plusDays(1).format(DateTimeFormatter.ofPattern("MMMM"));
            baseMessage = "Your monthly schedule as head nurse for " + monthName + " month:\n";
            contextLabel = "Monthly Duty Schedule";
        } else if ("Inpatient (IPD)".equalsIgnoreCase(safeMainCat) || "STAFF_NURSE".equalsIgnoreCase(safeMainCat)) {
            baseMessage = "You have been assigned to Ward: " + unitName + " for the week of " + weekRangeStr + ".\n\n";
            contextLabel = "Ward: " + unitName;
        } else if ("Doctor Consultation".equalsIgnoreCase(safeOpdType) || "CONSULTATION_NURSE".equalsIgnoreCase(safeMainCat)) {
            String extractDocName = unitName;
            if (extractDocName.contains(" (")) {
                extractDocName = extractDocName.substring(0, extractDocName.indexOf(" (")).trim();
            }
            
            StringBuilder docMsg = new StringBuilder();
            docMsg.append("You have been assigned to Doctor Consultation\n");
            docMsg.append("Doctor name - Dr. ").append(extractDocName).append("\n");
            
            Optional<DoctorConsultationFee> docOpt = doctorFeeRepository.findByDoctorNameIgnoreCase(extractDocName);
            if (docOpt.isPresent()) {
                DoctorConsultationFee doc = docOpt.get();
                if (doc.getSpecialization() != null && !doc.getSpecialization().isEmpty()) {
                    docMsg.append("Department - ").append(doc.getSpecialization()).append("\n");
                }
            }
            docMsg.append("For the week of ").append(weekRangeStr).append(".\n\n");
            baseMessage = docMsg.toString();
            contextLabel = "Doctor Consultation (Dr. " + extractDocName + ")";
        } else if ("OUTPATIENT_NURSE".equalsIgnoreCase(safeMainCat) || "Outpatient Nurse".equalsIgnoreCase(safeMainCat)) {
            baseMessage = "You have been assigned to Outpatient Room: " + unitName + " for the week of " + weekRangeStr + ".\n\n";
            contextLabel = "Outpatient Room: " + unitName;
        } else if ("OT_NURSE".equalsIgnoreCase(safeMainCat) || "Operation Theater".equalsIgnoreCase(safeMainCat)) {
            baseMessage = "You have been assigned to Operation Theater: " + unitName + " for the week of " + weekRangeStr + ".\n\n";
            contextLabel = "Operation Theater: " + unitName;
        } else if ("ICU_NURSE".equalsIgnoreCase(safeMainCat) || "Intensive Care Unit (ICU)".equalsIgnoreCase(safeMainCat)) {
            baseMessage = "You have been assigned to ICU Unit: " + unitName + " for the week of " + weekRangeStr + ".\n\n";
            contextLabel = "ICU Unit: " + unitName;
        } else if ("DRESSING_NURSE".equalsIgnoreCase(safeMainCat) || "Dressing Room".equalsIgnoreCase(safeMainCat)) {
            baseMessage = "You have been assigned to Dressing Room: " + unitName + " for the week of " + weekRangeStr + ".\n\n";
            contextLabel = "Dressing Room: " + unitName;
        } else {
            baseMessage = "You have been assigned to Section: " + unitName + " for the week of " + weekRangeStr + ".\n\n";
            contextLabel = "Section: " + unitName;
        }
        
        for (Map.Entry<String, List<String>> entry : techSchedule.entrySet()) {
            String staffId = entry.getKey();
            List<String> rawShifts = entry.getValue();
            rawShifts.sort(String::compareTo);
            
            List<String> formattedShifts = new ArrayList<>();
            for (String s : rawShifts) {
                formattedShifts.add(s.substring(s.indexOf('|') + 1));
            }
            String newScheduleStr = String.join("\n", formattedShifts);
            
            com.hms.Backend.nurse.model.NurseNotification lastNotif = prevNotifsMap.get(staffId);
            
            if (lastNotif != null && newScheduleStr.equals(lastNotif.getScheduleHash())) {
                prevNotifsMap.remove(staffId);
                continue;
            }
            
            com.hms.Backend.nurse.model.NurseNotification n = new com.hms.Backend.nurse.model.NurseNotification();
            n.setNurseId(staffId);
            n.setUnitName(unitName);
            n.setWeekStartDate(startDate);
            n.setScheduleHash(newScheduleStr);
            
            if ("Head Nurse".equals(safeMainCat) || "HEAD_NURSE".equals(safeMainCat)) {
                if (lastNotif == null) {
                    n.setTitle("New Monthly Duty Schedule");
                    n.setType("NEW_SCHEDULE");
                    n.setDetail(baseMessage + newScheduleStr);
                } else {
                    n.setTitle("Updated Monthly Duty Schedule");
                    n.setType("UPDATED_SCHEDULE");
                    n.setDetail(baseMessage + "(Updated)\n" + newScheduleStr);
                }
            } else {
                if (lastNotif == null) {
                    n.setTitle("New Weekly Duty Schedule");
                    n.setType("NEW_SCHEDULE");
                    n.setDetail(baseMessage + newScheduleStr);
                } else {
                    n.setTitle("Updated Weekly Duty Schedule");
                    n.setType("UPDATED_SCHEDULE");
                    n.setDetail("Your schedule for " + contextLabel + " has been updated for the week of " + weekRangeStr + ".\n\n" + newScheduleStr);
                }
            }
            nurseNotificationRepository.save(n);
            prevNotifsMap.remove(staffId);
        }
        
        for (Map.Entry<String, com.hms.Backend.nurse.model.NurseNotification> entry : prevNotifsMap.entrySet()) {
            String staffId = entry.getKey();
            com.hms.Backend.nurse.model.NurseNotification lastNotif = entry.getValue();
            
            if ("No shifts assigned".equals(lastNotif.getScheduleHash())) continue;
            
            com.hms.Backend.nurse.model.NurseNotification n = new com.hms.Backend.nurse.model.NurseNotification();
            n.setNurseId(staffId);
            n.setUnitName(unitName);
            n.setWeekStartDate(startDate);
            n.setScheduleHash("No shifts assigned");
            n.setTitle("Duty Assignment Removed");
            n.setType("SCHEDULE_REMOVED");
            n.setDetail("You have been removed from your duty assignment for " + contextLabel + " for the week of " + weekRangeStr + ".");
            nurseNotificationRepository.save(n);
        }
    }

    @Transactional
    public void addShiftAcrossWeeks(String staffType, String mainCategory, String opdType, String sectionTitle, String label, String roomName, String startTime, String endTime) {
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(staffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            for (AdminDutyScheduleUnit unit : week.getUnits()) {
                if (unit.getUnitName().equals(sectionTitle)) {
                    AdminDutyScheduleShift shift = new AdminDutyScheduleShift();
                    shift.setUnit(unit);
                    shift.setShiftLabel(label);
                    shift.setRoomName(roomName != null ? roomName : "");
                    shift.setStartTime(startTime);
                    shift.setEndTime(endTime);
                    enforceCanonicalShiftTimes(week, shift);
                    unit.getShifts().add(shift);
                }
            }
            weekRepository.save(week);
        }
    }

    @Transactional
    public void deleteShiftAcrossWeeks(String staffType, String mainCategory, String opdType, String sectionTitle, String label, String time) {
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(staffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            for (AdminDutyScheduleUnit unit : week.getUnits()) {
                if (unit.getUnitName().equals(sectionTitle)) {
                    unit.getShifts().removeIf(s -> s.getShiftLabel().equals(label) && (s.getStartTime() + " - " + s.getEndTime()).equals(time));
                }
            }
            weekRepository.save(week);
        }
    }

    @Transactional
    public void updateShiftAcrossWeeks(String staffType, String mainCategory, String opdType, String sectionTitle, String oldLabel, String oldTime, String newLabel, String newRoomName, String newStartTime, String newEndTime) {
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(staffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            for (AdminDutyScheduleUnit unit : week.getUnits()) {
                if (unit.getUnitName().equals(sectionTitle)) {
                    for (AdminDutyScheduleShift shift : unit.getShifts()) {
                        String currentLabel = shift.getShiftLabel();
                        String currentTime = shift.getStartTime() + " - " + shift.getEndTime();
                        if (currentLabel.equals(oldLabel) && currentTime.equals(oldTime)) {
                            shift.setShiftLabel(newLabel);
                            shift.setRoomName(newRoomName != null ? newRoomName : "");
                            shift.setStartTime(newStartTime);
                            shift.setEndTime(newEndTime);
                        }
                    }
                }
            }
            weekRepository.save(week);
        }
    }

    @Transactional
    public void deleteRoomAcrossWeeks(String staffType, String mainCategory, String opdType, String sectionTitle, String roomName) {
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(staffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            for (AdminDutyScheduleUnit unit : week.getUnits()) {
                if (unit.getUnitName().equals(sectionTitle)) {
                    unit.getShifts().removeIf(s -> s.getRoomName() != null && s.getRoomName().equals(roomName));
                }
            }
            weekRepository.save(week);
        }
    }

    @Transactional
    public void renameRoomAcrossWeeks(String staffType, String mainCategory, String opdType, String sectionTitle, String oldRoomName, String newRoomName) {
        List<AdminDutyScheduleWeek> allWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(staffType, mainCategory, opdType);
        for (AdminDutyScheduleWeek week : allWeeks) {
            for (AdminDutyScheduleUnit unit : week.getUnits()) {
                if (unit.getUnitName().equals(sectionTitle)) {
                    for (AdminDutyScheduleShift shift : unit.getShifts()) {
                        if (shift.getRoomName() != null && shift.getRoomName().equals(oldRoomName)) {
                            shift.setRoomName(newRoomName);
                        }
                    }
                }
            }
            weekRepository.save(week);
        }
    }

    /**
     * This is an important function. It initializes a schedule for a new week.
     * It either copies the layout from the previous week OR links it to Doctor settings.
     */
    @Transactional
    public AdminDutyScheduleWeek seedDefaults(String staffType, String weekStart, String mainCategory, String opdType) {
        LocalDate startDate = parseWeekStart(weekStart);
        AdminDutyScheduleWeek week = weekRepository
            .findFirstByStaffTypeIgnoreCaseAndWeekStartDateAndMainCategoryAndOpdTypeOrderByIdDesc(staffType, startDate, mainCategory, opdType)
            .orElseGet(() -> {
                AdminDutyScheduleWeek newWeek = new AdminDutyScheduleWeek();
                newWeek.setStaffType(staffType);
                newWeek.setWeekStartDate(startDate);
                newWeek.setWeekEndDate(startDate.plusDays(6));
                newWeek.setMainCategory(mainCategory);
                newWeek.setOpdType(opdType);
                return newWeek;
            });

        boolean isDocConsultation = "Nurses".equalsIgnoreCase(staffType) && (("Outpatient (OPD)".equalsIgnoreCase(mainCategory) && "Doctor Consultation".equalsIgnoreCase(opdType)) || "CONSULTATION_NURSE".equalsIgnoreCase(mainCategory));

        if (week.getId() != null && !week.getUnits().isEmpty() && !isDocConsultation && !isStructureInvalid(week)) {
            if ("Nurses".equalsIgnoreCase(staffType) && ("Inpatient (IPD)".equalsIgnoreCase(mainCategory) || "STAFF_NURSE".equalsIgnoreCase(mainCategory))) {
                if (syncMissingClinicalAreaWards(week, "INPATIENT_WARD")) {
                    return weekRepository.save(week);
                }
            } else if ("Nurses".equalsIgnoreCase(staffType) && "ICU_NURSE".equalsIgnoreCase(mainCategory)) {
                if (syncMissingClinicalAreaWards(week, "ICU_UNIT")) {
                    return weekRepository.save(week);
                }
            } else if ("Nurses".equalsIgnoreCase(staffType) && "OT_NURSE".equalsIgnoreCase(mainCategory)) {
                if (syncMissingOtRooms(week)) {
                    return weekRepository.save(week);
                }
            } else if ("Nurses".equalsIgnoreCase(staffType) && "DRESSING_NURSE".equalsIgnoreCase(mainCategory)) {
                if (syncMissingDressingRooms(week)) {
                    return weekRepository.save(week);
                }
            } else if ("Nurses".equalsIgnoreCase(staffType) && ("OUTPATIENT_NURSE".equalsIgnoreCase(mainCategory) || "Outpatient Nurse".equalsIgnoreCase(mainCategory))) {
                if (syncMissingOpdRooms(week)) {
                    return weekRepository.save(week);
                }
            }
            return week;
        }

        if (isDocConsultation) {
            syncDoctorConsultation(week);
        } else {
            // Try to copy structure from most recent week
            List<AdminDutyScheduleWeek> existingWeeks = weekRepository.findByStaffTypeIgnoreCaseAndMainCategoryAndOpdType(staffType, mainCategory, opdType);
            AdminDutyScheduleWeek sourceWeek = existingWeeks.stream()
                .filter(w -> !w.getUnits().isEmpty())
                .sorted((w1, w2) -> w2.getWeekStartDate().compareTo(w1.getWeekStartDate()))
                .findFirst()
                .orElse(null);

            if (sourceWeek != null) {
                copyStructure(sourceWeek, week);
                
                // Sync newly created wards/units from Ward Management
                if ("Nurses".equalsIgnoreCase(staffType) && ("Inpatient (IPD)".equalsIgnoreCase(mainCategory) || "STAFF_NURSE".equalsIgnoreCase(mainCategory))) {
                    syncMissingClinicalAreaWards(week, "INPATIENT_WARD");
                } else if ("Nurses".equalsIgnoreCase(staffType) && "ICU_NURSE".equalsIgnoreCase(mainCategory)) {
                    syncMissingClinicalAreaWards(week, "ICU_UNIT");
                } else if ("Nurses".equalsIgnoreCase(staffType) && "OT_NURSE".equalsIgnoreCase(mainCategory)) {
                    syncMissingOtRooms(week);
                } else if ("Nurses".equalsIgnoreCase(staffType) && "DRESSING_NURSE".equalsIgnoreCase(mainCategory)) {
                    syncMissingDressingRooms(week);
                } else if ("Nurses".equalsIgnoreCase(staffType) && ("OUTPATIENT_NURSE".equalsIgnoreCase(mainCategory) || "Outpatient Nurse".equalsIgnoreCase(mainCategory))) {
                    syncMissingOpdRooms(week);
                }
            } else {
                // Fallback to hardcoded defaults
                JsonNode seededSections = objectMapper.valueToTree(defaultSectionsForStaff(staffType, mainCategory, opdType));
                updateWeekEntitiesFromJson(week, (ArrayNode) seededSections);
            }
        }

        return weekRepository.save(week);
    }

    /**
     * This function connects OPD Nurse schedules to Doctor duty hours.
     * It reads the Doctor's available time and creates matching slots for the Nurses.
     */
    private void syncDoctorConsultation(AdminDutyScheduleWeek week) {
        List<DoctorConsultationFee> doctorConfigs = doctorFeeRepository.findAll();
        if (doctorConfigs.isEmpty()) {
            setupEmptyWarningUnit(week);
            return;
        }

        Map<String, AdminDutyScheduleUnit> existingUnits = week.getUnits().stream()
            .collect(Collectors.toMap(AdminDutyScheduleUnit::getUnitName, u -> u, (u1, u2) -> u1));
        
        List<AdminDutyScheduleUnit> updatedUnits = new ArrayList<>();
        int unitOrder = 0;
        
        for (DoctorConsultationFee docConfig : doctorConfigs) {
            String unitName = docConfig.getDoctorName() + " (" + docConfig.getSpecialization() + ")";
            AdminDutyScheduleUnit unit = existingUnits.get(unitName);
            
            if (unit == null) {
                unit = new AdminDutyScheduleUnit();
                unit.setScheduleWeek(week);
                unit.setUnitName(unitName);
            }
            
            unit.setBadge(docConfig.getSpecialization());
            unit.setDotColor("bg-blue-400");
            unit.setDisplayOrder(unitOrder++);
            
            Map<String, AdminDutyScheduleShift> existingShifts = unit.getShifts().stream()
                .collect(Collectors.toMap(s -> s.getStartTime() + " - " + s.getEndTime(), s -> s, (s1, s2) -> s1));
            
            for (AdminDutyScheduleShift s : unit.getShifts()) {
                s.setActiveDays("");
            }

            int shiftOrder = 0;
            List<DoctorDutyConsultation> doctorDuties = doctorDutyRepository
                .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(docConfig.getDoctorName(), docConfig.getSpecialization());

            for (DoctorDutyConsultation duty : doctorDuties) {
                if (Boolean.TRUE.equals(duty.getIsOff())) continue;
                int dayIdx = getDayIndex(duty.getDayOfWeek());
                String startTime = duty.getStartTime() != null ? duty.getStartTime() : "10:00 AM";
                String endTime = duty.getEndTime() != null ? duty.getEndTime() : "03:00 PM";
                String timeKey = startTime + " - " + endTime;

                AdminDutyScheduleShift shift = existingShifts.get(timeKey);
                if (shift == null) {
                    shift = new AdminDutyScheduleShift();
                    shift.setUnit(unit);
                    shift.setShiftLabel("Shift (" + timeKey + ")");
                    shift.setStartTime(startTime);
                    shift.setEndTime(endTime);
                    enforceCanonicalShiftTimes(week, shift);
                    unit.getShifts().add(shift);
                    existingShifts.put(timeKey, shift);
                }

                String current = shift.getActiveDays();
                if (current == null || current.isEmpty()) {
                    shift.setActiveDays(String.valueOf(dayIdx));
                } else if (!Arrays.asList(current.split(",")).contains(String.valueOf(dayIdx))) {
                    shift.setActiveDays(current + "," + dayIdx);
                }
                shift.setDisplayOrder(shiftOrder++);
            }
            unit.getShifts().removeIf(s -> s.getActiveDays() == null || s.getActiveDays().isEmpty());
            updatedUnits.add(unit);
        }
        
        week.getUnits().clear();
        week.getUnits().addAll(updatedUnits);
    }

    @Transactional
    public void syncAllDoctorConsultationDutyWeeks() {
        try {
            List<AdminDutyScheduleWeek> docWeeks = weekRepository.findAll().stream()
                .filter(w -> "Nurses".equalsIgnoreCase(w.getStaffType()) && (
                    "CONSULTATION_NURSE".equalsIgnoreCase(w.getMainCategory()) ||
                    ("Outpatient (OPD)".equalsIgnoreCase(w.getMainCategory()) && "Doctor Consultation".equalsIgnoreCase(w.getOpdType()))
                ))
                .collect(Collectors.toList());
            
            for (AdminDutyScheduleWeek week : docWeeks) {
                syncDoctorConsultation(week);
                weekRepository.save(week);
            }
        } catch (Exception e) {
            // log error
        }
    }

    private void setupEmptyWarningUnit(AdminDutyScheduleWeek week) {
        week.getUnits().clear();
        AdminDutyScheduleUnit dummy = new AdminDutyScheduleUnit();
        dummy.setScheduleWeek(week);
        dummy.setUnitName("No doctors configured in Duty & Fee Settings");
        dummy.setBadge("No Data");
        dummy.setDotColor("bg-red-400");
        dummy.setDisplayOrder(0);
        week.getUnits().add(dummy);
    }

    /**
     * Copies the visual structure (Units and Shifts) from one week to another.
     * Use this when starting a new week to avoid manual re-entry.
     */
    private void copyStructure(AdminDutyScheduleWeek source, AdminDutyScheduleWeek target) {
        Map<String, List<AdminDutyShiftAssignment>> existingAssignments = new HashMap<>();
        for (AdminDutyScheduleUnit existingUnit : target.getUnits()) {
            for (AdminDutyScheduleShift existingShift : existingUnit.getShifts()) {
                String key = existingUnit.getUnitName() + "::" + existingShift.getShiftLabel();
                existingAssignments.put(key, new ArrayList<>(existingShift.getAssignments()));
            }
        }

        target.getUnits().clear();
        for (AdminDutyScheduleUnit sourceUnit : source.getUnits()) {
            AdminDutyScheduleUnit targetUnit = new AdminDutyScheduleUnit();
            targetUnit.setScheduleWeek(target);
            targetUnit.setUnitName(sourceUnit.getUnitName());
            targetUnit.setBadge(sourceUnit.getBadge());
            targetUnit.setDotColor(sourceUnit.getDotColor());
            targetUnit.setDisplayOrder(sourceUnit.getDisplayOrder());
            
            for (AdminDutyScheduleShift sourceShift : sourceUnit.getShifts()) {
                AdminDutyScheduleShift targetShift = new AdminDutyScheduleShift();
                targetShift.setUnit(targetUnit);
                targetShift.setShiftLabel(sourceShift.getShiftLabel());
                targetShift.setRoomName(sourceShift.getRoomName());
                targetShift.setStartTime(sourceShift.getStartTime());
                targetShift.setEndTime(sourceShift.getEndTime());
                enforceCanonicalShiftTimes(target, targetShift);
                targetShift.setDisplayOrder(sourceShift.getDisplayOrder());
                targetShift.setActiveDays(sourceShift.getActiveDays());
                
                String key = sourceUnit.getUnitName() + "::" + sourceShift.getShiftLabel();
                List<AdminDutyShiftAssignment> restored = existingAssignments.get(key);
                if (restored != null) {
                    for (AdminDutyShiftAssignment a : restored) {
                        AdminDutyShiftAssignment copy = new AdminDutyShiftAssignment();
                        copy.setShift(targetShift);
                        copy.setDutyDate(a.getDutyDate());
                        copy.setStaffId(a.getStaffId());
                        targetShift.getAssignments().add(copy);
                    }
                }
                targetUnit.getShifts().add(targetShift);
            }
            target.getUnits().add(targetUnit);
        }
    }

    /**
     * Saves the entire schedule data (units, shifts, and staff names) into the database.
     */
    public void updateWeekEntitiesFromJson(AdminDutyScheduleWeek week, ArrayNode sections) {
        week.getUnits().clear();
        for (int i = 0; i < sections.size(); i++) {
            JsonNode sectionNode = sections.get(i);
            AdminDutyScheduleUnit unit = new AdminDutyScheduleUnit();
            unit.setScheduleWeek(week);
            unit.setUnitName(sectionNode.path("title").asText(""));
            unit.setBadge(sectionNode.path("badge").asText(""));
            unit.setDotColor(sectionNode.path("dotColor").asText(""));
            unit.setDisplayOrder(i);
            
            JsonNode shiftsNode = sectionNode.path("shifts");
            if (shiftsNode.isArray()) {
                for (int j = 0; j < shiftsNode.size(); j++) {
                    JsonNode shiftNode = shiftsNode.get(j);
                    String time = shiftNode.path("time").asText("");
                    String[] times = time.split(" - ");
                    String startTime = times.length > 0 ? times[0] : "";
                    String endTime = times.length > 1 ? times[1] : "";
                    
                    AdminDutyScheduleShift shift = new AdminDutyScheduleShift();
                    shift.setUnit(unit);
                    shift.setShiftLabel(shiftNode.path("label").asText(""));
                    shift.setRoomName(shiftNode.path("roomName").asText(""));
                    shift.setStartTime(startTime);
                    shift.setEndTime(endTime);
                    enforceCanonicalShiftTimes(week, shift);
                    shift.setDisplayOrder(j);
                    shift.setActiveDays(shiftNode.path("activeDays").asText(""));
                    
                    JsonNode staffByDayNode = shiftNode.path("staffByDay");
                    if (staffByDayNode.isArray()) {
                        for (int k = 0; k < staffByDayNode.size(); k++) {
                            JsonNode dayStaffNode = staffByDayNode.get(k);
                            if (dayStaffNode.isArray()) {
                                // staffByDay is indexed by logicalIndex: 0=Sun, 1=Mon, ..., 6=Sat
                                // weekStartDate is Sunday, so k=0 -> Sunday = weekStart + 0
                                boolean isHeadNurse = "Nurses".equalsIgnoreCase(week.getStaffType()) && 
                                                      ("Head Nurse".equalsIgnoreCase(week.getMainCategory()) || "HEAD_NURSE".equalsIgnoreCase(week.getMainCategory()));
                                
                                java.util.List<LocalDate> dutyDates = new ArrayList<>();
                                if (isHeadNurse) {
                                    LocalDate monthStart = week.getWeekStartDate();
                                    if (k == 0) {
                                        for (int d = 1; d <= 15; d++) {
                                            dutyDates.add(monthStart.withDayOfMonth(d));
                                        }
                                    } else if (k == 1) {
                                        int lastDay = monthStart.lengthOfMonth();
                                        for (int d = 16; d <= lastDay; d++) {
                                            dutyDates.add(monthStart.withDayOfMonth(d));
                                        }
                                    }
                                } else {
                                    dutyDates.add(week.getWeekStartDate().plusDays(k));
                                }

                                for (LocalDate dutyDate : dutyDates) {
                                    for (JsonNode staffNode : dayStaffNode) {
                                        String sid = staffNode.asText();
                                        if (sid == null || sid.trim().isEmpty()) continue;
                                        sid = sid.trim().toUpperCase();
                                        String finalSid = sid;
                                        boolean alreadyExists = shift.getAssignments().stream()
                                                .anyMatch(a -> dutyDate.equals(a.getDutyDate()) && finalSid.equalsIgnoreCase(a.getStaffId()));
                                        if (!alreadyExists) {
                                            AdminDutyShiftAssignment assignment = new AdminDutyShiftAssignment();
                                            assignment.setShift(shift);
                                            assignment.setDutyDate(dutyDate);
                                            assignment.setStaffId(sid);
                                            shift.getAssignments().add(assignment);
                                        }
                                    }
                                }
                            }
                        }
                    }
                    unit.getShifts().add(shift);
                }
            }
            week.getUnits().add(unit);
        }
    }

    public boolean isWardOrUnitActive(String unitName) {
        if (unitName == null || unitName.trim().isEmpty()) return true;
        String cleanTitle = unitName.trim();

        // 1. Check exact Ward name or "WardName (DeptCode)"
        List<Ward> allWards = wardRepository.findAll();
        for (Ward ward : allWards) {
            String titleWithCode = buildWardTitle(ward);
            if (ward.getName().equalsIgnoreCase(cleanTitle) || titleWithCode.equalsIgnoreCase(cleanTitle)) {
                return !"Inactive".equalsIgnoreCase(ward.getStatus());
            }
        }

        // 2. Check exact Department name / code (for departments in Ward Management)
        if (departmentRepository != null) {
            List<Department> allDepts = departmentRepository.findAll();
            for (Department dept : allDepts) {
                if (dept.getName() != null && dept.getName().equalsIgnoreCase(cleanTitle)) {
                    return !"Inactive".equalsIgnoreCase(dept.getStatus());
                }
                if (dept.getCode() != null && dept.getCode().equalsIgnoreCase(cleanTitle)) {
                    return !"Inactive".equalsIgnoreCase(dept.getStatus());
                }
            }
        }

        // 3. Check room/bed (e.g. "Room 101" or "101" or "Room 120" or "Room 123")
        if (cleanTitle.toLowerCase().startsWith("room ")) {
            String bedNumStr = cleanTitle.substring(5).trim();
            try {
                int bedNum = Integer.parseInt(bedNumStr.replaceAll("[^0-9]", ""));
                List<Bed> beds = bedRepository.findAll();
                List<Department> allDepts = departmentRepository != null ? departmentRepository.findAll() : Collections.emptyList();
                List<Ward> allWardsList = wardRepository.findAll();

                List<Bed> matchingBeds = beds.stream()
                    .filter(b -> b.getBedNumber() == bedNum)
                    .collect(Collectors.toList());

                if (!matchingBeds.isEmpty()) {
                    boolean anyActive = matchingBeds.stream().anyMatch(bed -> {
                        if ("Inactive".equalsIgnoreCase(bed.getStatus())) return false;
                        
                        if (bed.getWardId() != null) {
                            Optional<Ward> parentWard = allWardsList.stream().filter(w -> w.getId() != null && w.getId().equals(bed.getWardId())).findFirst();
                            if (parentWard.isPresent() && "Inactive".equalsIgnoreCase(parentWard.get().getStatus())) {
                                return false;
                            }
                        }
                        if (bed.getDepartmentId() != null) {
                            Optional<Department> parentDept = allDepts.stream().filter(d -> d.getId() != null && d.getId().equals(bed.getDepartmentId())).findFirst();
                            if (parentDept.isPresent() && "Inactive".equalsIgnoreCase(parentDept.get().getStatus())) {
                                return false;
                            }
                        }
                        if (bed.getWardUnit() != null && !bed.getWardUnit().trim().isEmpty()) {
                            String unitTrim = bed.getWardUnit().trim();
                            Optional<Department> deptByName = allDepts.stream()
                                .filter(d -> (d.getName() != null && d.getName().equalsIgnoreCase(unitTrim)) || (d.getCode() != null && d.getCode().equalsIgnoreCase(unitTrim)))
                                .findFirst();
                            if (deptByName.isPresent() && "Inactive".equalsIgnoreCase(deptByName.get().getStatus())) {
                                return false;
                            }
                            Optional<Ward> wardByName = allWardsList.stream()
                                .filter(w -> (w.getName() != null && w.getName().equalsIgnoreCase(unitTrim)) || (w.getDepartmentCode() != null && w.getDepartmentCode().equalsIgnoreCase(unitTrim)))
                                .findFirst();
                            if (wardByName.isPresent() && "Inactive".equalsIgnoreCase(wardByName.get().getStatus())) {
                                return false;
                            }
                        }
                        return true;
                    });
                    return anyActive;
                }
            } catch (Exception ignored) {}

            // Check ConsultationRoom entity by room number
            if (consultationRoomRepository != null) {
                try {
                    String roomNumStr = bedNumStr.replaceAll("[^0-9]", "");
                    List<ConsultationRoom> consultRooms = consultationRoomRepository.findAll();
                    List<Department> allDepts = departmentRepository != null ? departmentRepository.findAll() : Collections.emptyList();
                    List<ConsultationRoom> matchingRooms = consultRooms.stream()
                        .filter(r -> {
                            if (r.getRoomNumber() == null) return false;
                            String cleanR = r.getRoomNumber().replaceAll("[^0-9]", "");
                            return cleanR.equals(roomNumStr) || r.getRoomNumber().equalsIgnoreCase(cleanTitle);
                        })
                        .collect(Collectors.toList());
                    if (!matchingRooms.isEmpty()) {
                        return matchingRooms.stream().anyMatch(r -> {
                            if ("Inactive".equalsIgnoreCase(r.getStatus())) return false;
                            if (r.getDepartmentId() != null) {
                                Optional<Department> parentDept = allDepts.stream().filter(d -> d.getId() != null && d.getId().equals(r.getDepartmentId())).findFirst();
                                if (parentDept.isPresent() && "Inactive".equalsIgnoreCase(parentDept.get().getStatus())) {
                                    return false;
                                }
                            }
                            return true;
                        });
                    }
                } catch (Exception ignored) {}
            }
        }
        return true;
    }

    public Map<String, Object> mapWeekToSectionsResponse(AdminDutyScheduleWeek week, String weekStartStr) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("id", week.getId());
        response.put("staffType", week.getStaffType());
        
        List<Map<String, Object>> sections = new ArrayList<>();
        for (AdminDutyScheduleUnit unit : week.getUnits()) {
            Map<String, Object> sectionMap = new LinkedHashMap<>();
            sectionMap.put("title", unit.getUnitName());
            sectionMap.put("badge", unit.getBadge());
            sectionMap.put("dotColor", unit.getDotColor());
            
            boolean active = isWardOrUnitActive(unit.getUnitName());
            sectionMap.put("isDeactivated", !active);
            sectionMap.put("status", active ? "Active" : "Inactive");
            
            List<Map<String, Object>> shiftsList = new ArrayList<>();
            for (AdminDutyScheduleShift shift : unit.getShifts()) {
                Map<String, Object> shiftMap = new LinkedHashMap<>();
                shiftMap.put("label", shift.getShiftLabel());
                shiftMap.put("roomName", shift.getRoomName() != null ? shift.getRoomName() : "");
                
                String timeStr = shift.getStartTime();
                if (shift.getEndTime() != null && !shift.getEndTime().isEmpty()) {
                    timeStr += " - " + shift.getEndTime();
                }
                shiftMap.put("time", timeStr);
                
                List<List<String>> staffByDay = emptyStaffByDay();
                for (AdminDutyShiftAssignment assignment : shift.getAssignments()) {
                    // staffByDay indexed by logicalIndex: 0=Sun, 1=Mon, ..., 6=Sat
                    // weekStartDate is Sunday, so dayIndex = dutyDate - weekStartDate
                    long dayIndex = ChronoUnit.DAYS.between(week.getWeekStartDate(), assignment.getDutyDate());
                    if (dayIndex >= 0 && dayIndex < 7) {
                        String sid = assignment.getStaffId();
                        if (sid != null && !sid.trim().isEmpty()) {
                            List<String> list = staffByDay.get((int) dayIndex);
                            if (!list.contains(sid)) {
                                list.add(sid);
                            }
                        }
                    }
                }
                shiftMap.put("staffByDay", staffByDay);
                shiftMap.put("activeDays", shift.getActiveDays() != null ? shift.getActiveDays() : "");
                shiftsList.add(shiftMap);
            }
            sectionMap.put("shifts", shiftsList);
            sections.add(sectionMap);
        }
        
        response.put("sections", sections);
        response.put("weekStart", weekStartStr);
        response.put("updatedAt", week.getUpdatedAt());
        return response;
    }

    private List<List<String>> emptyStaffByDay() {
        List<List<String>> list = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            list.add(new ArrayList<>());
        }
        return list;
    }

    private boolean syncMissingClinicalAreaWards(AdminDutyScheduleWeek week, String clinicalAreaType) {
        boolean addedAny = false;
        Set<String> seenUnitNames = new HashSet<>();
        boolean removedDuplicates = week.getUnits().removeIf(u -> {
            String name = u.getUnitName() == null ? "" : u.getUnitName().trim().toLowerCase();
            return !seenUnitNames.add(name);
        });
        if (removedDuplicates) addedAny = true;

        java.util.List<com.hms.Backend.admin.model.Ward> areaWards = wardRepository.findByClinicalAreaTypeIgnoreCase(clinicalAreaType);
        for (com.hms.Backend.admin.model.Ward ward : areaWards) {
            String finalTitle = buildWardTitle(ward);
            boolean exists = week.getUnits().stream().anyMatch(u -> u.getUnitName().equals(finalTitle));
            if (!exists) {
                AdminDutyScheduleUnit newUnit = new AdminDutyScheduleUnit();
                newUnit.setScheduleWeek(week);
                newUnit.setUnitName(finalTitle);
                newUnit.setBadge("Draft Mode");
                newUnit.setDotColor("bg-amber-400");
                newUnit.setDisplayOrder(week.getUnits().size());
                week.getUnits().add(newUnit);
                addedAny = true;
            }
        }
        return addedAny;
    }

    private boolean syncMissingOpdRooms(AdminDutyScheduleWeek week) {
        boolean addedAny = false;
        List<String> opdRoomTitles = new ArrayList<>();
        
        java.util.List<com.hms.Backend.admin.model.Ward> opdWards = wardRepository.findByClinicalAreaTypeIgnoreCase("OPD_ROOM");
        for (com.hms.Backend.admin.model.Ward ward : opdWards) {
            opdRoomTitles.add(buildWardTitle(ward));
        }

        List<com.hms.Backend.admin.model.Bed> allBeds = bedRepository.findAll();
        for (com.hms.Backend.admin.model.Bed bed : allBeds) {
            if (bed.getRoomCategory() != null && 
               (bed.getRoomCategory().equalsIgnoreCase("OPD_ROOM") || bed.getRoomCategory().equalsIgnoreCase("OPD"))) {
                String roomTitle = "Room " + bed.getBedNumber();
                if (!opdRoomTitles.contains(roomTitle)) {
                    opdRoomTitles.add(roomTitle);
                }
            }
        }

        // Deduplicate any existing units in week
        Set<String> seenUnitNames = new HashSet<>();
        boolean removedDuplicates = week.getUnits().removeIf(u -> {
            String name = u.getUnitName() == null ? "" : u.getUnitName().trim().toLowerCase();
            return !seenUnitNames.add(name);
        });
        if (removedDuplicates) addedAny = true;

        // Remove any doctor units accidentally present or deleted OPD rooms
        List<AdminDutyScheduleUnit> toRemove = week.getUnits().stream()
            .filter(u -> u.getUnitName().contains("(DEP-") 
                      || (u.getUnitName().contains("(") && u.getUnitName().contains(")"))
                      || !opdRoomTitles.contains(u.getUnitName()))
            .collect(Collectors.toList());

        if (!toRemove.isEmpty()) {
            for (AdminDutyScheduleUnit u : toRemove) {
                u.setScheduleWeek(null);
            }
            week.getUnits().removeAll(toRemove);
            addedAny = true;
        }

        for (String title : opdRoomTitles) {
            AdminDutyScheduleUnit unit = week.getUnits().stream()
                .filter(u -> u.getUnitName().equalsIgnoreCase(title))
                .findFirst()
                .orElse(null);

            if (unit == null) {
                unit = new AdminDutyScheduleUnit();
                unit.setScheduleWeek(week);
                unit.setUnitName(title);
                unit.setBadge("Draft Mode");
                unit.setDotColor("bg-amber-400");
                unit.setDisplayOrder(week.getUnits().size());
                week.getUnits().add(unit);
                addedAny = true;
            }

            if (unit.getShifts().isEmpty()) {
                AdminDutyScheduleShift dayShift = new AdminDutyScheduleShift();
                dayShift.setUnit(unit);
                dayShift.setShiftLabel("Day Shift");
                dayShift.setStartTime("12:00 AM");
                dayShift.setEndTime("12:00 PM");
                enforceCanonicalShiftTimes(week, dayShift);
                dayShift.setActiveDays("1,2,3,4,5,6,0");

                AdminDutyScheduleShift nightShift = new AdminDutyScheduleShift();
                nightShift.setUnit(unit);
                nightShift.setShiftLabel("Night Shift");
                nightShift.setStartTime("12:00 PM");
                nightShift.setEndTime("12:00 AM");
                enforceCanonicalShiftTimes(week, nightShift);
                nightShift.setActiveDays("1,2,3,4,5,6,0");

                unit.getShifts().add(dayShift);
                unit.getShifts().add(nightShift);
                addedAny = true;
            }
        }
        return addedAny;
    }

    private boolean syncMissingOtRooms(AdminDutyScheduleWeek week) {
        boolean addedAny = false;
        List<String> otRoomTitles = new ArrayList<>();
        
        java.util.List<com.hms.Backend.admin.model.Ward> otWards = wardRepository.findByClinicalAreaTypeIgnoreCase("OPERATION_THEATRE_ROOM");
        for (com.hms.Backend.admin.model.Ward ward : otWards) {
            otRoomTitles.add(buildWardTitle(ward));
        }

        List<com.hms.Backend.admin.model.Bed> allBeds = bedRepository.findAll();
        for (com.hms.Backend.admin.model.Bed bed : allBeds) {
            if (bed.getRoomCategory() != null && 
               (bed.getRoomCategory().equalsIgnoreCase("OPERATION_THEATRE_ROOM") 
             || bed.getRoomCategory().equalsIgnoreCase("OT_ROOM")
             || bed.getRoomCategory().equalsIgnoreCase("OT"))) {
                String rNum = String.valueOf(bed.getBedNumber()).trim();
                String roomTitle = rNum.toLowerCase().startsWith("room") ? rNum : "Room " + rNum;
                if (!otRoomTitles.contains(roomTitle)) {
                    otRoomTitles.add(roomTitle);
                }
            }
        }

        // Deduplicate any existing units in week
        Set<String> seenUnitNames = new HashSet<>();
        boolean removedDuplicates = week.getUnits().removeIf(u -> {
            String name = u.getUnitName() == null ? "" : u.getUnitName().trim().toLowerCase();
            return !seenUnitNames.add(name);
        });
        if (removedDuplicates) addedAny = true;

        // Remove any old Department units (e.g. Operation Theater A (DEP-004)) or deleted OT rooms
        List<AdminDutyScheduleUnit> toRemoveOt = week.getUnits().stream()
            .filter(u -> u.getUnitName().contains("(DEP-") 
                      || ((u.getUnitName().contains("(") && u.getUnitName().contains(")")) && !u.getUnitName().startsWith("Room"))
                      || !otRoomTitles.contains(u.getUnitName()))
            .collect(Collectors.toList());

        if (!toRemoveOt.isEmpty()) {
            for (AdminDutyScheduleUnit u : toRemoveOt) {
                u.setScheduleWeek(null);
            }
            week.getUnits().removeAll(toRemoveOt);
            addedAny = true;
        }

        for (String title : otRoomTitles) {
            AdminDutyScheduleUnit unit = week.getUnits().stream()
                .filter(u -> u.getUnitName().equalsIgnoreCase(title))
                .findFirst()
                .orElse(null);

            if (unit == null) {
                unit = new AdminDutyScheduleUnit();
                unit.setScheduleWeek(week);
                unit.setUnitName(title);
                unit.setBadge("Draft Mode");
                unit.setDotColor("bg-amber-400");
                unit.setDisplayOrder(week.getUnits().size());
                week.getUnits().add(unit);
                addedAny = true;
            }

            if (unit.getShifts().isEmpty()) {
                AdminDutyScheduleShift dayShift = new AdminDutyScheduleShift();
                dayShift.setUnit(unit);
                dayShift.setShiftLabel("Day Shift");
                dayShift.setStartTime("12:00 AM");
                dayShift.setEndTime("12:00 PM");
                enforceCanonicalShiftTimes(week, dayShift);
                dayShift.setActiveDays("1,2,3,4,5,6,0");

                AdminDutyScheduleShift nightShift = new AdminDutyScheduleShift();
                nightShift.setUnit(unit);
                nightShift.setShiftLabel("Night Shift");
                nightShift.setStartTime("12:00 PM");
                nightShift.setEndTime("12:00 AM");
                enforceCanonicalShiftTimes(week, nightShift);
                nightShift.setActiveDays("1,2,3,4,5,6,0");

                unit.getShifts().add(dayShift);
                unit.getShifts().add(nightShift);
                addedAny = true;
            }
        }
        return addedAny;
    }

    private boolean syncMissingDressingRooms(AdminDutyScheduleWeek week) {
        boolean addedAny = false;
        List<String> dressingRoomTitles = new ArrayList<>();
        List<Department> allDepts = departmentRepository != null ? departmentRepository.findAll() : Collections.emptyList();
        Set<Long> validDeptIds = allDepts.stream().map(Department::getId).collect(Collectors.toSet());
        Set<String> validDeptNames = allDepts.stream().filter(d -> d.getName() != null).map(d -> d.getName().toLowerCase().trim()).collect(Collectors.toSet());
        
        List<com.hms.Backend.admin.model.Bed> allBeds = bedRepository.findAll();
        for (com.hms.Backend.admin.model.Bed bed : allBeds) {
            if (bed.getRoomCategory() != null && 
               (bed.getRoomCategory().equalsIgnoreCase("DRESSING_ROOM") 
             || bed.getRoomCategory().equalsIgnoreCase("DRESSING"))) {
                
                boolean belongsToExistingDept = (bed.getDepartmentId() != null && validDeptIds.contains(bed.getDepartmentId()))
                    || (bed.getWardUnit() != null && validDeptNames.contains(bed.getWardUnit().toLowerCase().trim()));

                if (belongsToExistingDept || (bed.getDepartmentId() == null && bed.getWardId() == null)) {
                    String rNum = String.valueOf(bed.getBedNumber()).trim();
                    String roomTitle = rNum.toLowerCase().startsWith("room") ? rNum : "Room " + rNum;
                    if (!dressingRoomTitles.contains(roomTitle)) {
                        dressingRoomTitles.add(roomTitle);
                    }
                }
            }
        }

        java.util.List<com.hms.Backend.admin.model.Ward> dressingWards = wardRepository.findByClinicalAreaTypeIgnoreCase("DRESSING_ROOM");
        for (com.hms.Backend.admin.model.Ward ward : dressingWards) {
            if (ward.getDepartmentCode() == null || ward.getDepartmentCode().trim().isEmpty()) {
                String title = buildWardTitle(ward);
                if (!dressingRoomTitles.contains(title)) {
                    dressingRoomTitles.add(title);
                }
            }
        }

        // Deduplicate any existing units in week
        Set<String> seenUnitNames = new HashSet<>();
        boolean removedDuplicates = week.getUnits().removeIf(u -> {
            String name = u.getUnitName() == null ? "" : u.getUnitName().trim().toLowerCase();
            return !seenUnitNames.add(name);
        });
        if (removedDuplicates) addedAny = true;

        // Remove any old Department units (e.g. Dressing Room A (DEP-006)) or any non-existing dressing room units (e.g. Room 118, Room 119)
        List<AdminDutyScheduleUnit> toRemove = week.getUnits().stream()
            .filter(u -> u.getUnitName().contains("(DEP-") 
                      || u.getUnitName().toLowerCase().contains("dressing room a")
                      || !dressingRoomTitles.contains(u.getUnitName()))
            .collect(Collectors.toList());

        if (!toRemove.isEmpty()) {
            for (AdminDutyScheduleUnit u : toRemove) {
                u.setScheduleWeek(null);
            }
            week.getUnits().removeAll(toRemove);
            addedAny = true;
        }

        for (String title : dressingRoomTitles) {
            AdminDutyScheduleUnit unit = week.getUnits().stream()
                .filter(u -> u.getUnitName().equalsIgnoreCase(title))
                .findFirst()
                .orElse(null);

            if (unit == null) {
                unit = new AdminDutyScheduleUnit();
                unit.setScheduleWeek(week);
                unit.setUnitName(title);
                unit.setBadge("Draft Mode");
                unit.setDotColor("bg-amber-400");
                unit.setDisplayOrder(week.getUnits().size());
                week.getUnits().add(unit);
                addedAny = true;
            }

            if (unit.getShifts().isEmpty()) {
                AdminDutyScheduleShift dayShift = new AdminDutyScheduleShift();
                dayShift.setUnit(unit);
                dayShift.setShiftLabel("Day Shift");
                dayShift.setStartTime("12:00 AM");
                dayShift.setEndTime("12:00 PM");
                enforceCanonicalShiftTimes(week, dayShift);
                dayShift.setActiveDays("1,2,3,4,5,6,0");

                AdminDutyScheduleShift nightShift = new AdminDutyScheduleShift();
                nightShift.setUnit(unit);
                nightShift.setShiftLabel("Night Shift");
                nightShift.setStartTime("12:00 PM");
                nightShift.setEndTime("12:00 AM");
                enforceCanonicalShiftTimes(week, nightShift);
                nightShift.setActiveDays("1,2,3,4,5,6,0");

                unit.getShifts().add(dayShift);
                unit.getShifts().add(nightShift);
                addedAny = true;
            }
        }
        return addedAny;
    }

    /**
     * Builds display title for a ward: "WardName (DeptCode)" or just "WardName" if no code.
     */
    private String buildWardTitle(com.hms.Backend.admin.model.Ward ward) {
        String title = ward.getName();
        String code = ward.getDepartmentCode();
        if (code != null && !code.trim().isEmpty()) {
            title += " (" + code.trim() + ")";
        }
        return title;
    }

    /**
     * Ensures the Head Nurse section title shows the correct month for the viewed week.
     * Uses Thursday of the week (weekStartDate + 4 days = Sun + 4 = Thu) — ISO standard
     * for which month a week belongs to. Matches the frontend's Thursday-based weekRangeLabel.
     * Example: Week Jun 29 - Jul 5 → Thursday Jul 2 → "Schedule for the month : July"
     */
    private boolean syncHeadNurseMonth(AdminDutyScheduleWeek week) {
        // Thursday of this week = weekStartDate (Monday) + 3 days
        LocalDate thursday = week.getWeekStartDate().plusDays(3);
        String weekMonth = thursday.getMonth().getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.ENGLISH);
        String expectedTitle = "Schedule for the month : " + weekMonth;
        boolean updated = false;
        for (AdminDutyScheduleUnit unit : week.getUnits()) {
            if (unit.getUnitName() != null && unit.getUnitName().startsWith("Schedule for the month :")
                    && !unit.getUnitName().equals(expectedTitle)) {
                unit.setUnitName(expectedTitle);
                updated = true;
            }
        }
        return updated;
    }

    private boolean syncMissingInpatientWards(AdminDutyScheduleWeek week) {
        return syncMissingClinicalAreaWards(week, "INPATIENT_WARD");
    }

    private LocalDate parseWeekStart(String weekStart) {
        if (weekStart == null || weekStart.trim().isEmpty() || "default".equals(weekStart)) return LocalDate.now();
        try { return LocalDate.parse(weekStart.trim()); }
        catch (DateTimeParseException e) { return LocalDate.now(); }
    }

    private boolean isStructureInvalid(AdminDutyScheduleWeek week) {
        if ("Doctors".equalsIgnoreCase(week.getStaffType()) && !week.getUnits().isEmpty()) {
            boolean isOldDefault = "General Medicine".equals(week.getUnits().get(0).getUnitName());
            boolean hasOT = week.getUnits().stream().anyMatch(u -> "Operation Theater".equals(u.getUnitName()));
            return isOldDefault || !hasOT;
        }
        // For nurse categories, an empty week is valid (no wards created yet in Ward Management)
        if ("Nurses".equalsIgnoreCase(week.getStaffType())) {
            return false;
        }
        return week.getUnits().isEmpty();
    }

    private int getDayIndex(String dayName) {
        if (dayName == null) return -1;
        switch (dayName.trim().toLowerCase()) {
            case "monday":
            case "mon":
                return 0;
            case "tuesday":
            case "tue":
                return 1;
            case "wednesday":
            case "wed":
                return 2;
            case "thursday":
            case "thu":
                return 3;
            case "friday":
            case "fri":
                return 4;
            case "saturday":
            case "sat":
                return 5;
            case "sunday":
            case "sun":
                return 6;
            default:
                return -1;
        }
    }

    private List<Map<String, Object>> defaultSectionsForStaff(String staffType, String mainCategory, String opdType) {
        if ("Nurses".equalsIgnoreCase(staffType) && ("Head Nurse".equalsIgnoreCase(mainCategory) || "HEAD_NURSE".equalsIgnoreCase(mainCategory))) {
            String currentMonth = LocalDate.now().getMonth().getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.ENGLISH);
            return Arrays.asList(
                section("Schedule for the month : " + currentMonth, Arrays.asList(
                    shift("Morning Shift", "12:00 AM - 12:00 PM"),
                    shift("Night Shift", "12:00 PM - 12:00 AM")
                ))
            );
        }
        if ("Nurses".equalsIgnoreCase(staffType) && "Outpatient (OPD)".equalsIgnoreCase(mainCategory) && "Nurse Service".equalsIgnoreCase(opdType)) {
            return new ArrayList<>();
        }
        if ("Nurses".equalsIgnoreCase(staffType) && ("Inpatient (IPD)".equalsIgnoreCase(mainCategory) || "STAFF_NURSE".equalsIgnoreCase(mainCategory))) {
            List<Ward> wards = wardRepository.findByClinicalAreaTypeIgnoreCase("INPATIENT_WARD");
            return wards.stream()
                .map(ward -> section(buildWardTitle(ward), new ArrayList<>()))
                .collect(Collectors.toList());
        }
        if ("Nurses".equalsIgnoreCase(staffType) && "OUTPATIENT_NURSE".equalsIgnoreCase(mainCategory)) {
            List<String> opdRoomTitles = new ArrayList<>();
            List<Ward> opdWards = wardRepository.findByClinicalAreaTypeIgnoreCase("OPD_ROOM");
            for (Ward ward : opdWards) {
                opdRoomTitles.add(buildWardTitle(ward));
            }
            List<com.hms.Backend.admin.model.Bed> allBeds = bedRepository.findAll();
            for (com.hms.Backend.admin.model.Bed bed : allBeds) {
                if (bed.getRoomCategory() != null && 
                   (bed.getRoomCategory().equalsIgnoreCase("OPD_ROOM") || bed.getRoomCategory().equalsIgnoreCase("OPD"))) {
                    String roomTitle = "Room " + bed.getBedNumber();
                    if (!opdRoomTitles.contains(roomTitle)) {
                        opdRoomTitles.add(roomTitle);
                    }
                }
            }
            return opdRoomTitles.stream()
                .map(title -> section(title, Arrays.asList(
                    shift("Day Shift", "12:00 AM - 12:00 PM"),
                    shift("Night Shift", "12:00 PM - 12:00 AM")
                )))
                .collect(Collectors.toList());
        }
        if ("Nurses".equalsIgnoreCase(staffType) && "OT_NURSE".equalsIgnoreCase(mainCategory)) {
            List<String> otRoomTitles = new ArrayList<>();
            List<Ward> otWards = wardRepository.findByClinicalAreaTypeIgnoreCase("OPERATION_THEATRE_ROOM");
            for (Ward ward : otWards) {
                otRoomTitles.add(buildWardTitle(ward));
            }
            List<com.hms.Backend.admin.model.Bed> allBeds = bedRepository.findAll();
            for (com.hms.Backend.admin.model.Bed bed : allBeds) {
                if (bed.getRoomCategory() != null && 
                   (bed.getRoomCategory().equalsIgnoreCase("OPERATION_THEATRE_ROOM") 
                 || bed.getRoomCategory().equalsIgnoreCase("OT_ROOM")
                 || bed.getRoomCategory().equalsIgnoreCase("OT"))) {
                    String rNum = String.valueOf(bed.getBedNumber()).trim();
                    String roomTitle = rNum.toLowerCase().startsWith("room") ? rNum : "Room " + rNum;
                    if (!otRoomTitles.contains(roomTitle)) {
                        otRoomTitles.add(roomTitle);
                    }
                }
            }
            return otRoomTitles.stream()
                .map(title -> section(title, Arrays.asList(
                    shift("Day Shift", "12:00 AM - 12:00 PM"),
                    shift("Night Shift", "12:00 PM - 12:00 AM")
                )))
                .collect(Collectors.toList());
        }
        if ("Nurses".equalsIgnoreCase(staffType) && "ICU_NURSE".equalsIgnoreCase(mainCategory)) {
            List<Ward> icuUnits = wardRepository.findByClinicalAreaTypeIgnoreCase("ICU_UNIT");
            return icuUnits.stream()
                .map(ward -> section(buildWardTitle(ward), new ArrayList<>()))
                .collect(Collectors.toList());
        }
        if ("Nurses".equalsIgnoreCase(staffType) && "DRESSING_NURSE".equalsIgnoreCase(mainCategory)) {
            List<String> dressingRoomTitles = new ArrayList<>();
            List<Department> allDepts = departmentRepository != null ? departmentRepository.findAll() : Collections.emptyList();
            Set<Long> validDeptIds = allDepts.stream().map(Department::getId).collect(Collectors.toSet());
            Set<String> validDeptNames = allDepts.stream().filter(d -> d.getName() != null).map(d -> d.getName().toLowerCase().trim()).collect(Collectors.toSet());

            List<Ward> dressingWards = wardRepository.findByClinicalAreaTypeIgnoreCase("DRESSING_ROOM");
            for (Ward ward : dressingWards) {
                dressingRoomTitles.add(buildWardTitle(ward));
            }
            List<com.hms.Backend.admin.model.Bed> allBeds = bedRepository.findAll();
            for (com.hms.Backend.admin.model.Bed bed : allBeds) {
                if (bed.getRoomCategory() != null && 
                   (bed.getRoomCategory().equalsIgnoreCase("DRESSING_ROOM") 
                 || bed.getRoomCategory().equalsIgnoreCase("DRESSING"))) {
                    boolean belongsToExistingDept = (bed.getDepartmentId() != null && validDeptIds.contains(bed.getDepartmentId()))
                        || (bed.getWardUnit() != null && validDeptNames.contains(bed.getWardUnit().toLowerCase().trim()));
                    if (belongsToExistingDept || (bed.getDepartmentId() == null && bed.getWardId() == null)) {
                        String rNum = String.valueOf(bed.getBedNumber()).trim();
                        String roomTitle = rNum.toLowerCase().startsWith("room") ? rNum : "Room " + rNum;
                        if (!dressingRoomTitles.contains(roomTitle)) {
                            dressingRoomTitles.add(roomTitle);
                        }
                    }
                }
            }
            return dressingRoomTitles.stream()
                .map(title -> section(title, Arrays.asList(
                    shift("Day Shift", "12:00 AM - 12:00 PM"),
                    shift("Night Shift", "12:00 PM - 12:00 AM")
                )))
                .collect(Collectors.toList());
        }
        if ("Lab Technicians".equalsIgnoreCase(staffType)) {
            return getAvailableLabs().stream()
                .map(lab -> section(lab, new ArrayList<>()))
                .collect(java.util.stream.Collectors.toList());
        }
        if ("Doctors".equalsIgnoreCase(staffType)) {
            return Arrays.asList(
                section("General Ward", List.of(shift("Duty", ""))),
                section("Intensive Care Unit (ICU)", List.of(shift("Duty", ""))),
                section("Operation Theater", List.of(shift("Duty", "")))
            );
        }
        return new ArrayList<>();
    }

    private Map<String, Object> section(String title, List<Map<String, Object>> shifts) {
        return Map.of("title", title, "badge", "Draft Mode", "dotColor", "bg-amber-400", "shifts", shifts);
    }

    private Map<String, Object> shift(String label, String time) {
        return Map.of("label", label, "time", time, "staffByDay", emptyStaffByDay(), "activeDays", "");
    }

    public List<String> getAvailableLabs() {
        return Arrays.asList(
            "Hematology Lab",
            "Biochemistry Lab",
            "Microbiology Lab",
            "Pathology Lab",
            "Immunology Lab"
        );
    }

    @Transactional
    public Map<String, Object> validateOverlap(String staffId, String date, String time) {
        System.out.println("VALIDATE OVERLAP RECEIVED: staffId=" + staffId + ", date=" + date + ", time=" + time);
        Map<String, Object> response = new HashMap<>();
        response.put("conflict", false);
        
        try {
            LocalDate dutyDate = LocalDate.parse(date);
            String[] times = time.split(" - ");
            if (times.length < 2) return response;
            
            DateTimeFormatter formatter = new java.time.format.DateTimeFormatterBuilder()
                    .parseCaseInsensitive()
                    .appendPattern("h:mm a")
                    .toFormatter(java.util.Locale.ENGLISH);
            LocalTime newStart = LocalTime.parse(times[0].trim(), formatter);
            LocalTime newEnd = LocalTime.parse(times[1].trim(), formatter);

            // Fetch all existing assignments for this staff on this date
            List<AdminDutyScheduleWeek> weeks = weekRepository.findAll();
            for (AdminDutyScheduleWeek week : weeks) {
                if (!dutyDate.isBefore(week.getWeekStartDate()) && !dutyDate.isAfter(week.getWeekEndDate())) {
                    for (AdminDutyScheduleUnit unit : week.getUnits()) {
                        for (AdminDutyScheduleShift shift : unit.getShifts()) {
                            boolean hasAssignment = shift.getAssignments().stream()
                                    .anyMatch(a -> a.getStaffId().equals(staffId) && a.getDutyDate().equals(dutyDate));
                            
                            if (hasAssignment) {
                                String existingTime = shift.getStartTime() + " - " + shift.getEndTime();
                                
                                if (shift.getStartTime() != null && !shift.getStartTime().isEmpty() && 
                                    shift.getEndTime() != null && !shift.getEndTime().isEmpty()) {
                                    
                                    try {
                                        String[] existingTimes = existingTime.split(" - ");
                                        if (existingTimes.length < 2) continue;

                                        String existingStartTime = existingTimes[0].trim();
                                        String existingEndTime = existingTimes[1].trim();

                                        LocalTime existingStart = LocalTime.parse(existingStartTime, formatter);
                                        LocalTime existingEnd = LocalTime.parse(existingEndTime, formatter);
                                        
                                        if (isTimeOverlap(newStart, newEnd, existingStart, existingEnd)) {
                                            response.put("conflict", true);
                                            response.put("message", "Staff is already assigned to " + unit.getUnitName() + 
                                                                    " (" + shift.getShiftLabel() + ") from " + 
                                                                    existingStartTime + " to " + existingEndTime);
                                            return response;
                                        }
                                    } catch (DateTimeParseException e) {
                                        // Ignore parse errors for badly formatted existing times
                                        System.err.println("Failed to parse time for shift ID " + shift.getId() + ": " + e.getMessage());
                                    }
                                }
                            }
                        }
                    }
                }
            }
            
        } catch (Exception e) {
            System.err.println("Error validating overlap: " + e.getMessage());
        }
        
        return response;
    }

    private boolean isTimeOverlap(LocalTime s1, LocalTime e1, LocalTime s2, LocalTime e2) {
        if (s1.equals(s2)) return true;
        
        boolean cross1 = !e1.isAfter(s1);
        boolean cross2 = !e2.isAfter(s2);
        
        if (!cross1 && !cross2) {
            return s1.isBefore(e2) && e1.isAfter(s2);
        }
        if (cross1 && cross2) return true;
        
        if (cross1) {
            return e2.isAfter(s1) || s2.isBefore(e1);
        } else {
            return e1.isAfter(s2) || s1.isBefore(e2);
        }
    }

    /**
     * Enforces canonical start and end times for standard non-consultation Nurse Day/Night shifts.
     */
    private void enforceCanonicalShiftTimes(AdminDutyScheduleWeek week, AdminDutyScheduleShift shift) {
        if (week == null || shift == null || shift.getShiftLabel() == null) return;
        
        if (!"Nurses".equalsIgnoreCase(week.getStaffType())) return;
        
        boolean isConsultationNurse = "CONSULTATION_NURSE".equalsIgnoreCase(week.getMainCategory()) || 
            ("Outpatient (OPD)".equalsIgnoreCase(week.getMainCategory()) && "Doctor Consultation".equalsIgnoreCase(week.getOpdType()));
            
        if (isConsultationNurse) return;
        
        String label = shift.getShiftLabel().trim();
        if (label.equalsIgnoreCase("Day Shift") || label.equalsIgnoreCase("Morning Shift") || label.toLowerCase().contains("day")) {
            shift.setStartTime("12:00 AM");
            shift.setEndTime("12:00 PM");
        } else if (label.equalsIgnoreCase("Night Shift") || label.equalsIgnoreCase("Evening Shift") || label.toLowerCase().contains("night")) {
            shift.setStartTime("12:00 PM");
            shift.setEndTime("12:00 AM");
        } else if (shift.getStartTime() == null || shift.getStartTime().trim().isEmpty() || shift.getEndTime() == null || shift.getEndTime().trim().isEmpty()) {
            shift.setStartTime("12:00 AM");
            shift.setEndTime("12:00 PM");
        }
    }
}

